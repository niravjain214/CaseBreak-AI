import asyncio
import os
import sys
from pathlib import Path

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

TEST_DB = ROOT / "test_assistant_casebreak.db"
TEST_UPLOADS = ROOT / "uploads" / "test_assistant_run"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOADS)
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.core.config import settings  # noqa: E402
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.seed import seed_demo_data  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_assistant_db():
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


def test_assistant_lock_outdated_context_and_case_isolation():
    login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # Create a brand new case with NO analysis run yet -> assistant must be locked
    new_case = _request(
        "POST",
        "/api/v1/cases",
        headers=headers,
        json={"title": "Fresh Case Lock Test", "description": "Testing lock"},
    ).json()
    new_id = new_case["id"]

    st_locked = _request(
        "GET", f"/api/v1/cases/{new_id}/assistant/status", headers=headers
    ).json()
    assert st_locked["unlocked"] is False

    locked_q = _request(
        "POST",
        f"/api/v1/cases/{new_id}/query",
        headers=headers,
        json={"question": "Any findings?"},
    )
    assert locked_q.status_code == 409

    # Upload evidence -> marks context outdated; run ECL -> unlocks & clears outdated flag
    _request(
        "POST",
        f"/api/v1/cases/{new_id}/evidence",
        headers=headers,
        data={"media_type": "document"},
        files={"file": ("memo.txt", b"Warehouse gate 4 sealed at 23:00 UTC.", "text/plain")},
    )
    ecl_run = _request(
        "POST",
        f"/api/v1/cases/{new_id}/ecl/run",
        headers=headers,
        json={"hypothesis": "Gate 4 was sealed at 23:00 UTC."},
    )
    assert ecl_run.status_code == 201

    st_ready = _request(
        "GET", f"/api/v1/cases/{new_id}/assistant/status", headers=headers
    ).json()
    assert st_ready["unlocked"] is True
    assert st_ready["context_outdated"] is False

    # Grounded query returns citations with page location
    q_ok = _request(
        "POST",
        f"/api/v1/cases/{new_id}/query",
        headers=headers,
        json={"question": "What does memo.txt say about gate 4?"},
    )
    assert q_ok.status_code == 200
    body = q_ok.json()
    assert body["answer_state"] == "grounded"
    assert len(body["citations"]) >= 1
    assert body["citations"][0]["location"] == "page 1"

    # Unmatched query explicitly reports insufficient_information
    q_missing = _request(
        "POST",
        f"/api/v1/cases/{new_id}/query",
        headers=headers,
        json={"question": "What color was the submarine?"},
    )
    assert q_missing.status_code == 200
    assert q_missing.json()["answer_state"] == "insufficient_information"

    # New evidence marks context outdated until next analysis run completes
    _request(
        "POST",
        f"/api/v1/cases/{new_id}/evidence",
        headers=headers,
        data={"media_type": "document"},
        files={"file": ("shift2.txt", b"Second shift log.", "text/plain")},
    )
    st_outdated = _request(
        "GET", f"/api/v1/cases/{new_id}/assistant/status", headers=headers
    ).json()
    assert st_outdated["context_outdated"] is True
