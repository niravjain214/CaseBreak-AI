import asyncio
import os
import sys
from pathlib import Path

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

TEST_DB = ROOT / "test_ecl_casebreak.db"
TEST_UPLOADS = ROOT / "uploads" / "test_ecl_run"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOADS)
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32chars"

from app.core.config import settings  # noqa: E402
from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.ecl_engine import classify_claim_pair, detect_evidence_gaps  # noqa: E402
from app.services.seed import seed_demo_data  # noqa: E402
from app.services.temporal_engine import compare_temporal_events, normalize_timestamp  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_ecl_db():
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


def test_temporal_engine_precision_and_clock_offset():
    ts_a = normalize_timestamp("2026-11-17 02:14 UTC")
    ts_b = normalize_timestamp("2026-11-17 02:19 UTC", clock_offset_seconds=-300)
    assert ts_a.precision == "minute"
    assert ts_b.precision == "minute"

    cmp_aligned = compare_temporal_events(ts_a, ts_b, tolerance_seconds=60)
    assert cmp_aligned["relation"] == "aligned_within_tolerance"
    assert cmp_aligned["delta_seconds"] == 0

    # A timestamp difference alone never proves contradiction
    ts_c = normalize_timestamp("2026-11-17 03:00 UTC")
    cmp_diff = compare_temporal_events(ts_a, ts_c, tolerance_seconds=60)
    assert cmp_diff["relation"] == "offset_or_sequence_difference"


def test_semantic_classification_outcomes():
    c1 = classify_claim_pair(
        "Zero after-hours movement after 01:45 UTC.",
        "Forklift moved 2 unmarked pallets in Bay 3.",
    )
    assert c1["classification"] == "potentially_conflicting"

    c2 = classify_claim_pair(
        "Contractor badge #409 entered Gate B at 02:11 UTC.",
        "Contractor badge #409 logged at Gate B.",
    )
    assert c2["classification"] == "compatible"

    c3 = classify_claim_pair("Weather report shows clear sky.", "Invoice total is 4500.")
    assert c3["classification"] == "unrelated"


def test_versioned_ecl_run_and_gap_detection():
    login = _request(
        "POST",
        "/api/v1/auth/login",
        json={"email": settings.demo_user_email, "password": settings.demo_user_password},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    case_id = _request("GET", "/api/v1/cases", headers=headers).json()[0]["id"]

    # Seeded camera has unknown clock_offset_seconds -> gap expected
    db = SessionLocal()
    try:
        gaps = detect_evidence_gaps(db, case_id)
        assert any(g["gap_type"] == "unknown_clock_offset" for g in gaps)
    finally:
        db.close()

    # Run ECL v1
    r1 = _request(
        "POST",
        f"/api/v1/cases/{case_id}/ecl/run",
        headers=headers,
        json={"hypothesis": "Pallet movement occurred in Bay 3 after 02:14 UTC."},
    )
    assert r1.status_code == 201
    b1 = r1.json()
    assert b1["version"] == 1
    assert len(b1["potential_conflicts"]) >= 1
    assert any(len(c["claim_ids"]) >= 1 for c in b1["potential_conflicts"])
    assert any(len(c["video_event_ids"]) >= 1 for c in b1["potential_conflicts"])
    assert len(b1["alternative_explanations"]) >= 1
    assert len(b1["recommended_next_checks"]) >= 1

    # Run ECL v2 and verify version increments
    r2 = _request(
        "POST",
        f"/api/v1/cases/{case_id}/ecl/run",
        headers=headers,
        json={"hypothesis": "Transfer was an authorized off-schedule move."},
    )
    assert r2.status_code == 201
    assert r2.json()["version"] == 2

    hist = _request("GET", f"/api/v1/cases/{case_id}/ecl/history", headers=headers).json()
    assert len(hist) >= 2
    assert hist[0]["version"] == 2
