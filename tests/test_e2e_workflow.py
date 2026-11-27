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

TEST_DB = ROOT / "test_e2e_casebreak.db"
TEST_UPLOADS = ROOT / "uploads" / "test_e2e_run"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOADS)
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.core.config import settings  # noqa: E402
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.seed import seed_demo_data  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_e2e_db():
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


def test_complete_e2e_investigation_workflow():
    # 1. Login as demo investigator
    login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # 2. Create a new fictional case
    case_res = _request(
        "POST",
        "/api/v1/cases",
        headers=headers,
        json={
            "title": "Fictional Dock 7 Seal Audit",
            "description": "End-to-end verification of fictional manifest and video clip.",
        },
    )
    assert case_res.status_code == 201
    case_id = case_res.json()["id"]

    # 3. Verify another unassigned user is blocked (case-level authorization)
    other = _request(
        "POST",
        "/api/v1/auth/register",
        json={
            "email": "outsider_e2e@casebreak.local",
            "password": "OutsiderPassword123!",
            "full_name": "Outsider",
            "role": "investigator",
        },
    )
    assert other.status_code == 201
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}
    assert _request("GET", f"/api/v1/cases/{case_id}", headers=other_headers).status_code == 403

    # 4. Upload fictional document & video (preserve originals + derivatives)
    doc_bytes = b"Zero after-hours movement declared at Dock 7 after 01:00 UTC."
    doc_up = _request(
        "POST",
        f"/api/v1/cases/{case_id}/evidence",
        headers=headers,
        data={"media_type": "document"},
        files={"file": ("dock7_manifest.txt", doc_bytes, "text/plain")},
    )
    assert doc_up.status_code == 201
    assert doc_up.json()["sha256_hash"] == hashlib.sha256(doc_bytes).hexdigest()

    vid_bytes = b"\x00\x00\x00\x18ftypmp42fictional-dock7-clip"
    vid_up = _request(
        "POST",
        f"/api/v1/cases/{case_id}/video/upload",
        headers=headers,
        files={"file": ("dock7_cam.mp4", vid_bytes, "video/mp4")},
    )
    assert vid_up.status_code == 202
    vid_id = vid_up.json()["evidence_id"]

    for _ in range(30):
        jobs = _request("GET", f"/api/v1/cases/{case_id}/video/jobs", headers=headers).json()
        if any(j["evidence_id"] == vid_id and j["status"] == "completed" for j in jobs):
            break
        time.sleep(0.1)

    # 5. Run ECL v1
    ecl_v1 = _request(
        "POST",
        f"/api/v1/cases/{case_id}/ecl/run",
        headers=headers,
        json={"hypothesis": "Movement occurred at Dock 7 after 01:00 UTC."},
    )
    assert ecl_v1.status_code == 201
    assert ecl_v1.json()["version"] == 1

    # Add timeline event so ECL has a finding or review seeded challenge
    ecl_state = _request("GET", f"/api/v1/cases/{case_id}/ecl", headers=headers).json()
    if ecl_state["challenges"]:
        cid = ecl_state["challenges"][0]["id"]
        orig_title = ecl_state["challenges"][0]["title"]
        rev = _request(
            "POST",
            f"/api/v1/cases/{case_id}/ecl/challenges/{cid}/review",
            headers=headers,
            json={
                "decision": "Edit",
                "edited_summary": "Verified movement requires clock offset check.",
                "note": "Human reviewer adjusted wording.",
            },
        )
        assert rev.status_code == 200
        # Original AI finding remains immutable
        assert rev.json()["original_title"] == orig_title
        assert rev.json()["decision"] == "Edit"

    # 6. Query Investigation Assistant (now unlocked)
    q_res = _request(
        "POST",
        f"/api/v1/cases/{case_id}/query",
        headers=headers,
        json={"question": "What does dock7_manifest.txt state?"},
    )
    assert q_res.status_code == 200
    assert q_res.json()["answer_state"] == "grounded"

    # 7. Generate ReportLab PDF Report
    pdf_res = _request("GET", f"/api/v1/cases/{case_id}/reports/pdf", headers=headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF-")

    # 8. Verify Audit Logs captured report generation & actions
    logs = _request("GET", f"/api/v1/cases/{case_id}/audit-logs", headers=headers).json()
    assert any(l["action"] == "report_generated" for l in logs)
