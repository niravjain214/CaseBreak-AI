import asyncio
import os
import sys
from pathlib import Path

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

TEST_DB = ROOT / "test_google_auth_casebreak.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.core.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_auth_db():
    if TEST_DB.exists():
        TEST_DB.unlink()
    Base.metadata.create_all(bind=engine)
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


def test_google_login_creates_user_and_rejects_unverified(monkeypatch):
    monkeypatch.setattr(
        "app.api.auth.google_id_token.verify_oauth2_token",
        lambda token, _req, _cid: {
            "email": "tanay.google@casebreak.local",
            "email_verified": True,
            "name": "Tanay S",
        },
    )
    res = _request("POST", "/api/v1/auth/google", json={"credential": "valid-google-id-token"})
    assert res.status_code == 200
    body = res.json()
    assert body["user"]["email"] == "tanay.google@casebreak.local"
    assert body["access_token"]

    monkeypatch.setattr(
        "app.api.auth.google_id_token.verify_oauth2_token",
        lambda token, _req, _cid: {"email": "bad@casebreak.local", "email_verified": False},
    )
    bad = _request("POST", "/api/v1/auth/google", json={"credential": "unverified-token-123"})
    assert bad.status_code == 401


def test_single_device_session_invalidates_previous_login(monkeypatch):
    monkeypatch.setattr(
        "app.api.auth.google_id_token.verify_oauth2_token",
        lambda token, _req, _cid: {
            "email": "single.device@casebreak.local",
            "email_verified": True,
            "name": "Single Device",
        },
    )
    first = _request("POST", "/api/v1/auth/google", json={"credential": "device-1-token-123"})
    assert first.status_code == 200
    token1 = first.json()["access_token"]

    # First device works before second login
    me1 = _request("GET", "/api/v1/auth/me", headers={"Authorization": f"Bearer {token1}"})
    assert me1.status_code == 200

    # Second device logs in -> first device token is invalidated (401)
    second = _request("POST", "/api/v1/auth/google", json={"credential": "device-2-token-123"})
    assert second.status_code == 200
    token2 = second.json()["access_token"]

    me1_after = _request("GET", "/api/v1/auth/me", headers={"Authorization": f"Bearer {token1}"})
    assert me1_after.status_code == 401

    me2 = _request("GET", "/api/v1/auth/me", headers={"Authorization": f"Bearer {token2}"})
    assert me2.status_code == 200
