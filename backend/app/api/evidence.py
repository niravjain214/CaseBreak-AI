import re
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_case_access, require_roles
from app.models.entities import Camera, Case, Claim, Event, Evidence, User
from app.schemas.api import CameraCreate, EvidenceOut
from app.services.evidence_service import (
    ALLOWED_TYPES,
    index_text_page,
    save_evidence_with_integrity,
)
from app.services.seed import record_audit

router = APIRouter(prefix="/cases/{case_id}", tags=["evidence"])


@router.get("/evidence", response_model=list[EvidenceOut])
def list_evidence(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    return (
        db.query(Evidence)
        .filter(Evidence.case_id == case_id)
        .order_by(Evidence.created_at.desc())
        .all()
    )


@router.post("/evidence", response_model=EvidenceOut, status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    case_id: str,
    media_type: str = Form("document"),
    file: UploadFile = File(...),
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    case = require_case_access(case_id, user, db, write=True)
    if media_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail=f"Invalid media_type '{media_type}'")

    saved = await save_evidence_with_integrity(case_id, file, media_type)
    case.context_outdated = True
    item = Evidence(
        id=saved["id"],
        case_id=case_id,
        uploaded_by=user.id,
        filename=saved["filename"],
        media_type=media_type,
        mime_type=saved["mime_type"],
        file_size_bytes=saved["file_size_bytes"],
        sha256_hash=saved["sha256_hash"],
        original_path=saved["original_path"],
        derivative_path=saved["derivative_path"],
        status="completed",
        extracted_summary=saved["summary"],
    )
    db.add(item)
    db.flush()

# Index every extracted page or logical section, plus claims & timestamped events
    for section in saved.get("extracted_sections", []):
        section_text = section.get("text", "").strip()
        page_num = section.get("page_number", 1)

        if section_text:
            index_text_page(
                db=db,
                case_id=case_id,
                evidence_id=item.id,
                text=section_text,
                page_number=page_num,
            )
            for line in section_text.splitlines():
                clean_line = line.strip()
                if len(clean_line) < 6 or clean_line.upper().startswith("CASEBREAK"):
                    continue
                db.add(
                    Claim(
                        case_id=case_id,
                        evidence_id=item.id,
                        statement=clean_line[:500],
                        source_ref=f"{item.filename} · p.{page_num}",
                        confidence=0.85,
                    )
                )
                ts_match = re.search(r"\b(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\s*UTC)?|\d{2}:\d{2})\b", clean_line)
                if ts_match:
                    db.add(
                        Event(
                            case_id=case_id,
                            evidence_id=item.id,
                            event_time=ts_match.group(1),
                            title=clean_line[:120],
                            details=clean_line,
                            source_ref=f"{item.filename} · p.{page_num}",
                            verified=False,
                        )
                    )
    record_audit(
        db,
        action="evidence_uploaded",
        actor_id=user.id,
        case_id=case_id,
        target_type="evidence",
        target_id=item.id,
        details=f"sha256={item.sha256_hash}",
    )
    db.commit()
    db.refresh(item)
    return item


@router.delete("/evidence/{evidence_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_evidence(
    case_id: str,
    evidence_id: str,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    item = (
        db.query(Evidence)
        .filter(Evidence.id == evidence_id, Evidence.case_id == case_id)
        .first()
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Evidence item not found")
    record_audit(
        db,
        action="evidence_deleted",
        actor_id=user.id,
        case_id=case_id,
        target_type="evidence",
        target_id=evidence_id,
    )
    db.delete(item)
    db.commit()


@router.get("/cameras")
def list_cameras(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    cams = db.query(Camera).filter(Camera.case_id == case_id).all()
    return [{"id": c.id, "name": c.name, "location": c.location, "rtsp_url": c.rtsp_url} for c in cams]


@router.post("/cameras", status_code=status.HTTP_201_CREATED)
def create_camera(
    case_id: str,
    payload: CameraCreate,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    cam = Camera(
        case_id=case_id,
        name=payload.name,
        location=payload.location,
        rtsp_url=payload.rtsp_url,
        clock_offset_seconds=payload.clock_offset_seconds,
    )
    db.add(cam)
    db.commit()
    db.refresh(cam)
    return {"id": cam.id, "name": cam.name, "location": cam.location, "rtsp_url": cam.rtsp_url}
