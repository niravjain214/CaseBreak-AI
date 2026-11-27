import hashlib
import json
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, require_case_access, require_roles
from app.models.entities import (
    AnalysisRun,
    Camera,
    Case,
    DetectionZone,
    Evidence,
    TrackObservation,
    User,
    VideoSegment,
    VideoStream,
)
from app.services.evidence_service import _safe_filename
from app.services.seed import record_audit
from app.services.video_service import enqueue_video_job, validate_rtsp_url

router = APIRouter(prefix="/cases/{case_id}/video", tags=["video"])

MAX_VIDEO_BYTES = 100 * 1024 * 1024
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".mkv", ".webm"}


class RtspStreamRequest(BaseModel):
    camera_name: str = Field(min_length=1, max_length=255)
    location: str = ""
    rtsp_url: str = Field(min_length=8, max_length=1024)


class ZoneCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    camera_id: str | None = None
    bbox: list[float] = Field(min_length=4, max_length=4)


@router.post("/upload", status_code=status.HTTP_202_ACCEPTED)
async def upload_video(
    case_id: str,
    file: UploadFile = File(...),
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    case = require_case_access(case_id, user, db, write=True)
    safe_name = _safe_filename(file.filename or "video.mp4")
    if Path(safe_name).suffix.lower() not in ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported video format; use mp4, mov, avi, mkv, or webm")
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Empty video upload")
    if len(raw_bytes) > MAX_VIDEO_BYTES:
        raise HTTPException(status_code=413, detail="Video exceeds 100 MB upload limit")
    case.context_outdated = True
    sha256_hash = hashlib.sha256(raw_bytes).hexdigest()
    ev_id = str(uuid.uuid4())

    originals_dir = Path(settings.upload_dir) / "originals" / case_id
    originals_dir.mkdir(parents=True, exist_ok=True)
    original_path = originals_dir / f"{ev_id}_{safe_name}"
    original_path.write_bytes(raw_bytes)

    ev = Evidence(
        id=ev_id,
        case_id=case_id,
        uploaded_by=user.id,
        filename=safe_name,
        media_type="video",
        mime_type=file.content_type or "video/mp4",
        file_size_bytes=len(raw_bytes),
        sha256_hash=sha256_hash,
        original_path=str(original_path),
        status="queued",
        extracted_summary="Queued for video observation extraction.",
    )
    run = AnalysisRun(
        case_id=case_id,
        evidence_id=ev_id,
        run_type="video_mp4",
        status="queued",
    )
    db.add_all([ev, run])
    record_audit(
        db,
        action="video_uploaded",
        actor_id=user.id,
        case_id=case_id,
        target_type="evidence",
        target_id=ev_id,
        details=f"sha256={sha256_hash}",
    )
    db.commit()
    enqueue_video_job(ev_id, run.id)
    return {"evidence_id": ev_id, "run_id": run.id, "status": "queued", "sha256_hash": sha256_hash}


@router.post("/streams", status_code=status.HTTP_202_ACCEPTED)
def ingest_rtsp_stream(
    case_id: str,
    payload: RtspStreamRequest,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    case = require_case_access(case_id, user, db, write=True)
    if not validate_rtsp_url(payload.rtsp_url):
        raise HTTPException(status_code=400, detail="RTSP URL must use rtsp:// or rtsps://")
    case.context_outdated = True

    cam = Camera(
        case_id=case_id,
        name=payload.camera_name,
        location=payload.location,
        rtsp_url=payload.rtsp_url,
    )
    db.add(cam)
    db.flush()

    stream = VideoStream(case_id=case_id, camera_id=cam.id, status="queued")
    db.add(stream)
    db.flush()

    ev_id = str(uuid.uuid4())
    originals_dir = Path(settings.upload_dir) / "originals" / case_id
    originals_dir.mkdir(parents=True, exist_ok=True)
    rec_path = originals_dir / f"{ev_id}_stream.mp4"

    ev = Evidence(
        id=ev_id,
        case_id=case_id,
        uploaded_by=user.id,
        filename=f"{_safe_filename(payload.camera_name)}.mp4",
        media_type="video",
        mime_type="video/mp4",
        file_size_bytes=0,
        sha256_hash="0" * 64,
        original_path=str(rec_path),
        status="queued",
        extracted_summary="Queued for RTSP stream recording and analysis.",
    )
    run = AnalysisRun(
        case_id=case_id,
        evidence_id=ev_id,
        run_type="video_rtsp",
        status="queued",
    )
    db.add_all([ev, run])
    record_audit(
        db,
        action="rtsp_stream_started",
        actor_id=user.id,
        case_id=case_id,
        target_type="video_stream",
        target_id=stream.id,
    )
    db.commit()
    enqueue_video_job(ev_id, run.id, rtsp_url=payload.rtsp_url, stream_id=stream.id)
    return {"stream_id": stream.id, "evidence_id": ev_id, "run_id": run.id, "status": "queued"}


@router.get("/streams")
def list_streams(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    rows = db.query(VideoStream).filter(VideoStream.case_id == case_id).all()
    return [
        {"id": s.id, "camera_id": s.camera_id, "status": s.status, "started_at": s.started_at}
        for s in rows
    ]


@router.get("/jobs")
def list_video_jobs(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    runs = (
        db.query(AnalysisRun)
        .filter(AnalysisRun.case_id == case_id, AnalysisRun.run_type.in_(["video_mp4", "video_rtsp"]))
        .order_by(AnalysisRun.started_at.desc())
        .all()
    )
    return [
        {
            "run_id": r.id,
            "evidence_id": r.evidence_id,
            "run_type": r.run_type,
            "status": r.status,
            "retries": r.retries,
            "duration_ms": r.duration_ms,
            "frames_processed": r.frames_processed,
            "error_message": r.error_message,
        }
        for r in runs
    ]


@router.get("/zones")
def list_zones(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    zones = db.query(DetectionZone).filter(DetectionZone.case_id == case_id).all()
    return [
        {"id": z.id, "name": z.name, "camera_id": z.camera_id, "bbox": json.loads(z.bbox_json)}
        for z in zones
    ]


@router.post("/zones", status_code=status.HTTP_201_CREATED)
def create_zone(
    case_id: str,
    payload: ZoneCreateRequest,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    x1, y1, x2, y2 = payload.bbox
    if not (0.0 <= x1 < x2 <= 1.0 and 0.0 <= y1 < y2 <= 1.0):
        raise HTTPException(status_code=400, detail="Zone bbox must be normalized [x1,y1,x2,y2] in 0..1")
    zone = DetectionZone(
        case_id=case_id,
        camera_id=payload.camera_id,
        name=payload.name,
        bbox_json=json.dumps(payload.bbox),
    )
    db.add(zone)
    db.commit()
    db.refresh(zone)
    return {"id": zone.id, "name": zone.name, "bbox": payload.bbox}


@router.get("/summary")
def get_video_summary(
    case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    require_case_access(case_id, user, db)
    videos = (
        db.query(Evidence)
        .filter(Evidence.case_id == case_id, Evidence.media_type == "video")
        .order_by(Evidence.created_at.desc())
        .all()
    )
    tracks = db.query(TrackObservation).filter(TrackObservation.case_id == case_id).all()
    segments = db.query(VideoSegment).filter(VideoSegment.case_id == case_id).all()
    return {
        "videos": [
            {
                "id": v.id,
                "filename": v.filename,
                "status": v.status,
                "summary": v.extracted_summary,
                "observations": [
                    {
                        "id": t.id,
                        "track_label": f"Track #{t.track_id} · {t.label}",
                        "time_range": t.time_range,
                        "summary": t.summary,
                    }
                    for t in tracks
                    if t.evidence_id == v.id
                ],
                "segments": len([s for s in segments if s.evidence_id == v.id]),
            }
            for v in videos
        ]
    }
