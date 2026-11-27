import asyncio
import hashlib
import os
import sys
from pathlib import Path

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

# Isolate test DB and uploads in a temp path before importing app
TEST_DB = ROOT / "test_casebreak.db"
TEST_UPLOADS = ROOT / "uploads" / "test_run"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOADS)
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.core.config import settings  # noqa: E402
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.evidence_service import validate_ai_references  # noqa: E402
from app.services.seed import seed_demo_data  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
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


def test_health_and_demo_login():
    res = _request("GET", "/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    assert login.status_code == 200
    body = login.json()
    assert "access_token" in body
    assert "password_hash" not in body["user"]


def test_structured_error_on_unauthenticated_access():
    res = _request("GET", "/api/v1/cases")
    assert res.status_code == 401
    err = res.json()["error"]
    assert err["code"] == "HTTP_401"


def test_rbac_and_case_level_access_control():
    # Register a viewer who is NOT assigned to the demo case
    viewer = _request(
        "POST",
        "/api/v1/auth/register",
        json={
            "email": "viewer@casebreak.local",
            "password": "ViewerPassword123!",
            "full_name": "Viewer User",
            "role": "viewer",
        },
    )
    assert viewer.status_code == 201
    viewer_headers = {"Authorization": f"Bearer {viewer.json()['access_token']}"}

    # Viewer cannot create cases (RBAC)
    create_res = _request(
        "POST",
        "/api/v1/cases",
        headers=viewer_headers,
        json={"title": "Unauthorized Case", "description": "Should fail"},
    )
    assert create_res.status_code == 403

    # Demo investigator logs in and lists seeded case
    demo_login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    demo_headers = {"Authorization": f"Bearer {demo_login.json()['access_token']}"}
    cases = _request("GET", "/api/v1/cases", headers=demo_headers).json()
    assert len(cases) >= 1
    case_id = cases[0]["id"]

    # Unassigned viewer cannot access demo case
    denied = _request("GET", f"/api/v1/cases/{case_id}", headers=viewer_headers)
    assert denied.status_code == 403


def test_evidence_integrity_and_ai_reference_validation():
    demo_login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    headers = {"Authorization": f"Bearer {demo_login.json()['access_token']}"}
    case_id = _request("GET", "/api/v1/cases", headers=headers).json()[0]["id"]

    payload = b"Fictional gate log entry: Badge #409 entered at 02:11 UTC."
    expected_sha = hashlib.sha256(payload).hexdigest()

    upload = _request(
        "POST",
        f"/api/v1/cases/{case_id}/evidence",
        headers=headers,
        data={"media_type": "document"},
        files={"file": ("gate_log.txt", payload, "text/plain")},
    )
    assert upload.status_code == 201
    ev = upload.json()
    assert ev["sha256_hash"] == expected_sha

    # Verify original and derivative files are stored separately
    originals = list((TEST_UPLOADS / "originals" / case_id).glob(f"{ev['id']}_*"))
    derivatives = list((TEST_UPLOADS / "derivatives" / case_id).glob(f"{ev['id']}_*"))
    assert len(originals) == 1 and originals[0].read_bytes() == payload
    assert len(derivatives) == 1

    # Verify AI reference validation rejects hallucinated IDs
    db = SessionLocal()
    try:
        valid, rejected = validate_ai_references(db, case_id, [ev["id"], "hallucinated-id-999"])
        assert ev["id"] in valid
        assert "hallucinated-id-999" in rejected
    finally:
        db.close()

    # Query & ECL review endpoints work
    q_res = _request(
        "POST",
        f"/api/v1/cases/{case_id}/query",
        headers=headers,
        json={"question": "What does gate_log.txt say?"},
    )
    assert q_res.status_code == 200
    assert len(q_res.json()["validated_references"]) >= 1

    ecl = _request("GET", f"/api/v1/cases/{case_id}/ecl", headers=headers).json()
    challenge_id = ecl["challenges"][0]["id"]
    rev = _request(
        "POST",
        f"/api/v1/cases/{case_id}/ecl/challenges/{challenge_id}/review",
        headers=headers,
        json={"decision": "Accept", "note": "Confirmed against gate_log.txt"},
    )
    assert rev.status_code == 200
    assert rev.json()["decision"] == "Accept"
