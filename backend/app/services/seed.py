import hashlib
import json
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models.entities import (
    AnalysisRun,
    AuditLog,
    Camera,
    Case,
    CaseAssignment,
    ChallengeResult,
    Claim,
    Conflict,
    DocumentPage,
    Entity,
    Event,
    Evidence,
    EvidenceGap,
    Hypothesis,
    TrackObservation,
    User,
    VideoSegment,
)


def record_audit(
    db: Session,
    action: str,
    actor_id: str | None = None,
    case_id: str | None = None,
    target_type: str = "",
    target_id: str = "",
    details: str = "",
) -> None:
    db.add(
        AuditLog(
            case_id=case_id,
            actor_id=actor_id,
            action=action,
            target_type=target_type,
            target_id=target_id,
            details=details,
        )
    )


def seed_demo_data(db: Session) -> None:
    if db.query(User).first() is not None:
        return

    demo_user = User(
        email=settings.demo_user_email,
        password_hash=hash_password(settings.demo_user_password),
        full_name="Inspector R. Sharma (Demo)",
        role="investigator",
    )
    admin_user = User(
        email="admin@casebreak.local",
        password_hash=hash_password(settings.demo_user_password),
        full_name="System Administrator",
        role="admin",
    )
    db.add_all([demo_user, admin_user])
    db.flush()

    fictional_case = Case(
        code="CB-2026-041",
        title="Meridian Port Customs Discrepancy",
        description=(
            "Fictional audit of Berth 4 container manifest discrepancies between "
            "customs filings, gate logs, and loading-bay video records."
        ),
        status="active",
        created_by=demo_user.id,
    )
    db.add(fictional_case)
    db.flush()

    db.add(CaseAssignment(case_id=fictional_case.id, user_id=demo_user.id, access_level="write"))

    sample_dir = Path(settings.upload_dir) / "originals" / fictional_case.id
    sample_dir.mkdir(parents=True, exist_ok=True)
    sample_text = b"Fictional Manifest #MP-882: 18 sealed crates cleared 01:45 UTC. Zero after-hours movement."
    sample_file = sample_dir / "berth4_customs_manifest.txt"
    sample_file.write_bytes(sample_text)
    sha = hashlib.sha256(sample_text).hexdigest()

    ev_doc = Evidence(
        case_id=fictional_case.id,
        uploaded_by=demo_user.id,
        filename="berth4_customs_manifest.txt",
        media_type="document",
        mime_type="text/plain",
        file_size_bytes=len(sample_text),
        sha256_hash=sha,
        original_path=str(sample_file),
        status="completed",
        extracted_summary="Declares 18 sealed crates under Consignment #MP-882 cleared at 01:45 UTC.",
    )
    ev_vid = Evidence(
        case_id=fictional_case.id,
        uploaded_by=demo_user.id,
        filename="bay3_loading_clip.mp4",
        media_type="video",
        mime_type="video/mp4",
        file_size_bytes=1024,
        sha256_hash=hashlib.sha256(b"fictional-video-placeholder").hexdigest(),
        original_path="fictional/bay3_loading_clip.mp4",
        status="completed",
        extracted_summary="Processed via FFmpeg + YOLO + ByteTrack. Extracted 1 forklift observation.",
    )
    db.add_all([ev_doc, ev_vid])
    db.flush()

    db.add(
        DocumentPage(
            case_id=fictional_case.id,
            evidence_id=ev_doc.id,
            page_number=1,
            text_content=sample_text.decode("utf-8"),
        )
    )
    db.add(
        Claim(
            case_id=fictional_case.id,
            evidence_id=ev_doc.id,
            statement="Zero after-hours movement after 01:45 UTC.",
            source_ref=f"{ev_doc.id}:page:1",
            confidence=0.95,
        )
    )
    db.add(
        Entity(
            case_id=fictional_case.id,
            evidence_id=ev_doc.id,
            name="Consignment #MP-882",
            category="asset",
            mentions=3,
        )
    )
    db.add(
        Event(
            case_id=fictional_case.id,
            evidence_id=ev_doc.id,
            event_time="2026-11-17 01:45 UTC",
            title="Customs manifest #MP-882 filed",
            details="18 sealed crates cleared.",
            source_ref=ev_doc.filename,
            verified=True,
        )
    )
    cam = Camera(
        case_id=fictional_case.id,
        name="Bay 3 Loading Camera",
        location="Meridian Port Berth 4",
        rtsp_url=settings.mediamtx_rtsp_url,
    )
    db.add(cam)
    db.flush()

    db.add(
        VideoSegment(
            case_id=fictional_case.id,
            evidence_id=ev_vid.id,
            start_sec=0.0,
            end_sec=220.0,
            summary="After-hours forklift movement in Bay 3.",
        )
    )
    db.add(
        TrackObservation(
            case_id=fictional_case.id,
            evidence_id=ev_vid.id,
            track_id=4,
            label="forklift",
            time_range="02:14 - 02:19 UTC",
            confidence=0.94,
            summary="Forklift moved 2 unmarked pallets from Bay 3 toward East Exit.",
        )
    )
    db.add(
        Conflict(
            case_id=fictional_case.id,
            title="After-hours movement contradicts zero-transfer manifest",
            description="Manifest claims zero movement after 01:45 UTC; Bay 3 Track #4 shows movement at 02:14 UTC.",
            severity="high",
            evidence_refs_json=json.dumps([ev_doc.id, ev_vid.id]),
        )
    )
    db.add(
        EvidenceGap(
            case_id=fictional_case.id,
            title="Missing East Exit gate camera clip",
            description="No video uploaded for East Exit between 02:15 and 02:30 UTC.",
        )
    )
    db.add(
        Hypothesis(
            case_id=fictional_case.id,
            statement="Two pallets were transferred off-manifest after 02:14 UTC.",
            confidence=0.78,
        )
    )
    db.add(
        ChallengeResult(
            case_id=fictional_case.id,
            kind="contradiction",
            severity="high",
            title="After-hours movement contradicts zero-transfer manifest",
            description="Manifest #MP-882 conflicts with Bay 3 Track #4 observation.",
            evidence_refs_json=json.dumps([ev_doc.id, ev_vid.id]),
            status="open",
        )
    )
    db.add(AnalysisRun(case_id=fictional_case.id, run_type="seed_analysis", status="completed"))
    record_audit(
        db,
        action="seed_demo_case",
        actor_id=demo_user.id,
        case_id=fictional_case.id,
        target_type="case",
        target_id=fictional_case.id,
    )
    db.commit()
