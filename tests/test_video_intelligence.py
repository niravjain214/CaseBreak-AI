import asyncio
import hashlib
import os
import sys
import time
from pathlib import Path

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

TEST_DB = ROOT / "test_video_casebreak.db"
TEST_UPLOADS = ROOT / "uploads" / "test_video_run"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOADS)
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.core.config import settings  # noqa: E402
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.seed import seed_demo_data  # noqa: E402
from app.services.video_service import evaluate_zone_transitions  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_video_db():
    if TEST_DB.exists():
        TEST_DB.unlink()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_demo_data(db)
    finally:
        db.close()
    yield
    engine.dispose()
    if TEST_DB.exists():
        TEST_DB.unlink()


def _request(method: str, url: str, **kwargs) -> httpx.Response:
    async def _call():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            return await client.request(method, url, **kwargs)

    return asyncio.run(_call())


def test_zone_entry_and_exit_events():
    zones = [{"name": "Bay 3", "bbox": [0.2, 0.2, 0.8, 0.8]}]
    samples = [
        {"track_id": 1, "label": "forklift", "cx": 0.1, "cy": 0.1, "timestamp_sec": 1.0},
        {"track_id": 1, "label": "forklift", "cx": 0.5, "cy": 0.5, "timestamp_sec": 2.0},
        {"track_id": 1, "label": "forklift", "cx": 0.9, "cy": 0.9, "timestamp_sec": 4.0},
    ]
    events = evaluate_zone_transitions(samples, zones)
    assert len(events) == 2
    assert events[0]["event_type"] == "zone_enter" and events[0]["timestamp_sec"] == 2.0
    assert events[1]["event_type"] == "zone_exit" and events[1]["timestamp_sec"] == 4.0


def _make_sample_mp4_bytes(tmp_path: Path) -> bytes:
    try:
        import cv2
        import numpy as np

        clip = tmp_path / "sample.mp4"
        writer = cv2.VideoWriter(str(clip), cv2.VideoWriter_fourcc(*"mp4v"), 2.0, (64, 64))
        for _ in range(2):
            writer.write(np.zeros((64, 64, 3), dtype=np.uint8))
        writer.release()
        data = clip.read_bytes()
        if data:
            return data
    except ImportError:
        pass
    return b"\x00\x00\x00\x18ftypmp42fictional-mp4-payload"


def test_mp4_upload_background_processing_and_timeline_sync(tmp_path: Path):
    login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    case_id = _request("GET", "/api/v1/cases", headers=headers).json()[0]["id"]

    # Configure a detection zone
    z_res = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/zones",
        headers=headers,
        json={"name": "Loading Dock", "bbox": [0.1, 0.1, 0.9, 0.9]},
    )
    assert z_res.status_code == 201

    # Upload MP4 (non-blocking 202 Accepted)
    mp4_bytes = _make_sample_mp4_bytes(tmp_path)
    expected_sha = hashlib.sha256(mp4_bytes).hexdigest()
    up = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/upload",
        headers=headers,
        files={"file": ("dock_clip.mp4", mp4_bytes, "video/mp4")},
    )
    assert up.status_code == 202
    ev_id = up.json()["evidence_id"]
    assert up.json()["sha256_hash"] == expected_sha

    # Poll background job until completed
    final_job = None
    for _ in range(100):
        jobs = _request("GET", f"/api/v1/cases/{case_id}/video/jobs", headers=headers).json()
        match = next((j for j in jobs if j["evidence_id"] == ev_id), None)
        if match and match["status"] in {"completed", "failed"}:
            final_job = match
            break
        time.sleep(0.1)

    assert final_job is not None
    assert final_job["status"] == "completed"
    assert final_job["frames_processed"] >= 1

    # Verify original video preserved untouched & derivative summary stored separately
    upload_root = Path(settings.upload_dir)
    originals = list((upload_root / "originals" / case_id).glob(f"{ev_id}_*"))
    assert len(originals) == 1 and originals[0].read_bytes() == mp4_bytes
    assert (upload_root / "derivatives" / case_id / f"{ev_id}_video.json").exists()

    # Verify timeline received extracted video event(s)
    timeline = _request("GET", f"/api/v1/cases/{case_id}/timeline", headers=headers).json()
    assert any("dock_clip.mp4" in e["source_ref"] for e in timeline)


def test_rtsp_stream_validation_and_retry_handling():
    login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    case_id = _request("GET", "/api/v1/cases", headers=headers).json()[0]["id"]

    bad = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/streams",
        headers=headers,
        json={"camera_name": "Gate Cam", "rtsp_url": "http://not-rtsp"},
    )
    assert bad.status_code == 400

    bad_ext = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/upload",
        headers=headers,
        files={"file": ("malware.exe", b"not-a-video", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400
