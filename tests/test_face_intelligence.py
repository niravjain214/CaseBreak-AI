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

TEST_DB = ROOT / "test_face_casebreak.db"
TEST_UPLOADS = ROOT / "uploads" / "test_face_run"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOADS)
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.core.config import settings  # noqa: E402
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.face_redaction_service import normalize_blur_strength  # noqa: E402
from app.services.seed import seed_demo_data  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_face_db():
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


def test_blur_strength_normalization():
    assert normalize_blur_strength(24) == 25
    assert normalize_blur_strength(2) == 5
    assert normalize_blur_strength(120) == 99


def test_face_redaction_review_annotations_and_audit():
    login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    case_id = _request("GET", "/api/v1/cases", headers=headers).json()[0]["id"]

    # Upload a video item
    mp4_bytes = b"\x00\x00\x00\x18ftypmp42fictional-face-redaction-clip"
    expected_sha = hashlib.sha256(mp4_bytes).hexdigest()
    up = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/upload",
        headers=headers,
        files={"file": ("gate_entry.mp4", mp4_bytes, "video/mp4")},
    )
    assert up.status_code == 202
    ev_id = up.json()["evidence_id"]

    # Trigger configurable face redaction (blur_strength=30 -> normalized 31)
    red = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/{ev_id}/redact",
        headers=headers,
        json={"blur_strength": 30},
    )
    assert red.status_code == 202
    job_id = red.json()["job_id"]
    assert red.json()["blur_strength"] == 31

    # Poll until redaction completes
    job = None
    for _ in range(30):
        rows = _request(
            "GET", f"/api/v1/cases/{case_id}/video/{ev_id}/redactions", headers=headers
        ).json()
        match = next((r for r in rows if r["id"] == job_id), None)
        if match and match["status"] in {"completed", "failed"}:
            job = match
            break
        time.sleep(0.1)

    assert job is not None
    assert job["status"] == "completed"
    assert job["metadata"]["original_preserved"] is True
    assert job["metadata"]["original_sha256"] == expected_sha

    # Download redacted derivative over HTTP
    dl = _request(
        "GET", f"/api/v1/cases/{case_id}/video/redactions/{job_id}/download", headers=headers
    )
    assert dl.status_code == 200
    assert len(dl.content) > 0

    # Original file remains untouched
    upload_root = Path(settings.upload_dir)
    originals = list((upload_root / "originals" / case_id).glob(f"{ev_id}_*"))
    assert len(originals) == 1 and originals[0].read_bytes() == mp4_bytes

    # Human review of redacted footage
    rev = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/redactions/{job_id}/review",
        headers=headers,
        json={"review_status": "approved", "note": "Faces properly blurred"},
    )
    assert rev.status_code == 200
    assert rev.json()["review_status"] == "approved"

    # Human identity annotation (Unverified -> Verified -> Disputed)
    ann_res = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/{ev_id}/annotations",
        headers=headers,
        json={
            "identity_label": "Contractor D. Verma",
            "source_reference": "gate_access_ledger.csv row 19",
            "timestamp_sec": 12.5,
            "note": "Badge swipe matches entry timestamp.",
            "verification_status": "Unverified",
        },
    )
    assert ann_res.status_code == 201
    ann_id = ann_res.json()["id"]
    assert ann_res.json()["verification_status"] == "Unverified"

    upd = _request(
        "PATCH",
        f"/api/v1/cases/{case_id}/video/annotations/{ann_id}",
        headers=headers,
        json={"verification_status": "Verified"},
    )
    assert upd.status_code == 200
    assert upd.json()["verification_status"] == "Verified"

    # Verify audit trail recorded redaction and annotation operations
    logs = _request("GET", f"/api/v1/cases/{case_id}/audit-logs", headers=headers).json()
    actions = {l["action"] for l in logs}
    assert {
        "face_redaction_started",
        "face_redaction_completed",
        "redaction_reviewed",
        "identity_annotation_created",
        "identity_annotation_updated",
    }.issubset(actions)
