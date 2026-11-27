import json
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, require_case_access, require_roles
from app.models.entities import Evidence, RedactionJob, User, VideoAnnotation
from app.services.face_redaction_service import normalize_blur_strength, run_face_redaction
from app.services.seed import record_audit
from app.services.video_service import _EXECUTOR

router = APIRouter(prefix="/cases/{case_id}/video", tags=["face-intelligence"])


class RedactRequest(BaseModel):
    blur_strength: int = Field(default=25, ge=5, le=99)


class RedactionReviewRequest(BaseModel):
    review_status: Literal["approved", "rejected"]
    note: str = ""


class AnnotationCreateRequest(BaseModel):
    identity_label: str = Field(min_length=1, max_length=255)
    source_reference: str = Field(min_length=2, max_length=512)
    timestamp_sec: float = Field(ge=0.0)
    note: str = Field(min_length=1, max_length=2000)
    verification_status: Literal["Unverified", "Verified", "Disputed"] = "Unverified"


class AnnotationUpdateRequest(BaseModel):
    verification_status: Literal["Unverified", "Verified", "Disputed"]
    note: str | None = None


@router.post("/{evidence_id}/redact", status_code=status.HTTP_202_ACCEPTED)
def start_face_redaction(
    case_id: str,
    evidence_id: str,
    payload: RedactRequest,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    ev = (
        db.query(Evidence)
        .filter(Evidence.id == evidence_id, Evidence.case_id == case_id, Evidence.media_type == "video")
        .first()
    )
    if ev is None:
        raise HTTPException(status_code=404, detail="Video evidence item not found")

    blur = normalize_blur_strength(payload.blur_strength)
    job = RedactionJob(
        case_id=case_id,
        evidence_id=evidence_id,
        target_type="faces",
        blur_strength=blur,
        status="queued",
        review_status="pending_review",
    )
    db.add(job)
    db.flush()
    record_audit(
        db,
        action="face_redaction_started",
        actor_id=user.id,
        case_id=case_id,
        target_type="redaction_job",
        target_id=job.id,
        details=f"evidence={evidence_id},blur={blur}",
    )
    db.commit()
    _EXECUTOR.submit(run_face_redaction, job.id, user.id)
    return {"job_id": job.id, "evidence_id": evidence_id, "status": "queued", "blur_strength": blur}


@router.get("/{evidence_id}/redactions")
def list_redactions(
    case_id: str,
    evidence_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db)
    jobs = (
        db.query(RedactionJob)
        .filter(RedactionJob.case_id == case_id, RedactionJob.evidence_id == evidence_id)
        .order_by(RedactionJob.created_at.desc())
        .all()
    )
    return [
        {
            "id": j.id,
            "evidence_id": j.evidence_id,
            "blur_strength": j.blur_strength,
            "status": j.status,
            "faces_detected": j.faces_detected,
            "frames_processed": j.frames_processed,
            "output_path": j.output_path,
            "metadata": json.loads(j.metadata_json or "{}"),
            "review_status": j.review_status,
            "reviewed_by": j.reviewed_by,
        }
        for j in jobs
    ]


@router.post("/redactions/{job_id}/review")
def review_redaction(
    case_id: str,
    job_id: str,
    payload: RedactionReviewRequest,
    user: User = Depends(require_roles("admin", "investigator", "reviewer")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    job = (
        db.query(RedactionJob)
        .filter(RedactionJob.id == job_id, RedactionJob.case_id == case_id)
        .first()
    )
    if job is None:
        raise HTTPException(status_code=404, detail="Redaction job not found")
    job.review_status = payload.review_status
    job.reviewed_by = user.id
    record_audit(
        db,
        action="redaction_reviewed",
        actor_id=user.id,
        case_id=case_id,
        target_type="redaction_job",
        target_id=job.id,
        details=f"review_status={payload.review_status};note={payload.note}",
    )
    db.commit()
    return {
        "job_id": job.id,
        "review_status": job.review_status,
        "reviewed_by": user.id,
    }


@router.get("/redactions/{job_id}/download")
def download_redacted_output(
    case_id: str,
    job_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db)
    job = (
        db.query(RedactionJob)
        .filter(RedactionJob.id == job_id, RedactionJob.case_id == case_id)
        .first()
    )
    if job is None:
        raise HTTPException(status_code=404, detail="Redaction job not found")
    if job.status != "completed" or not job.output_path:
        raise HTTPException(status_code=409, detail="Redacted output is not ready yet")

    out_file = Path(job.output_path).resolve()
    upload_root = Path(settings.upload_dir).resolve()
    if not out_file.is_relative_to(upload_root) or not out_file.exists():
        raise HTTPException(status_code=404, detail="Redacted output file not found")

    media_type = "video/mp4" if out_file.suffix.lower() == ".mp4" else "application/json"
    return FileResponse(path=str(out_file), media_type=media_type, filename=out_file.name)


@router.get("/{evidence_id}/annotations")
def list_annotations(
    case_id: str,
    evidence_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db)
    rows = (
        db.query(VideoAnnotation)
        .filter(VideoAnnotation.case_id == case_id, VideoAnnotation.evidence_id == evidence_id)
        .order_by(VideoAnnotation.timestamp_sec.asc())
        .all()
    )
    return [
        {
            "id": a.id,
            "evidence_id": a.evidence_id,
            "reviewer_name": a.reviewer_name,
            "identity_label": a.identity_label,
            "source_reference": a.source_reference,
            "verification_status": a.verification_status,
            "timestamp_sec": a.timestamp_sec,
            "note": a.note,
            "created_at": a.created_at,
        }
        for a in rows
    ]


@router.post("/{evidence_id}/annotations", status_code=status.HTTP_201_CREATED)
def create_annotation(
    case_id: str,
    evidence_id: str,
    payload: AnnotationCreateRequest,
    user: User = Depends(require_roles("admin", "investigator", "reviewer")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    ev = (
        db.query(Evidence)
        .filter(Evidence.id == evidence_id, Evidence.case_id == case_id, Evidence.media_type == "video")
        .first()
    )
    if ev is None:
        raise HTTPException(status_code=404, detail="Video evidence item not found")

    ann = VideoAnnotation(
        case_id=case_id,
        evidence_id=evidence_id,
        author_id=user.id,
        reviewer_name=user.full_name,
        identity_label=payload.identity_label.strip(),
        source_reference=payload.source_reference.strip(),
        verification_status=payload.verification_status,
        timestamp_sec=payload.timestamp_sec,
        note=payload.note.strip(),
    )
    db.add(ann)
    db.flush()
    record_audit(
        db,
        action="identity_annotation_created",
        actor_id=user.id,
        case_id=case_id,
        target_type="video_annotation",
        target_id=ann.id,
        details=f"status={ann.verification_status},source={ann.source_reference}",
    )
    db.commit()
    db.refresh(ann)
    return {
        "id": ann.id,
        "evidence_id": ann.evidence_id,
        "reviewer_name": ann.reviewer_name,
        "identity_label": ann.identity_label,
        "source_reference": ann.source_reference,
        "verification_status": ann.verification_status,
        "timestamp_sec": ann.timestamp_sec,
        "note": ann.note,
        "created_at": ann.created_at,
    }


@router.patch("/annotations/{annotation_id}")
def update_annotation_status(
    case_id: str,
    annotation_id: str,
    payload: AnnotationUpdateRequest,
    user: User = Depends(require_roles("admin", "investigator", "reviewer")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    ann = (
        db.query(VideoAnnotation)
        .filter(VideoAnnotation.id == annotation_id, VideoAnnotation.case_id == case_id)
        .first()
    )
    if ann is None:
        raise HTTPException(status_code=404, detail="Annotation not found")
    ann.verification_status = payload.verification_status
    if payload.note is not None:
        ann.note = payload.note.strip()
    record_audit(
        db,
        action="identity_annotation_updated",
        actor_id=user.id,
        case_id=case_id,
        target_type="video_annotation",
        target_id=ann.id,
        details=f"status={ann.verification_status}",
    )
    db.commit()
    return {
        "id": ann.id,
        "verification_status": ann.verification_status,
        "note": ann.note,
    }
