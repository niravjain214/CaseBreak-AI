import json
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_case_access, require_roles
from app.models.entities import (
    AnalysisRun,
    AssistantSession,
    Case,
    ChallengeResult,
    Claim,
    Conflict,
    Entity,
    Event,
    Evidence,
    EvidenceGap,
    Hypothesis,
    Review,
    TrackObservation,
    User,
)
from app.schemas.api import ChallengeReviewRequest, EclRunRequest, EventCreate, QueryRequest, QueryResponse
from app.services.assistant_service import answer_case_question, get_assistant_status
from app.services.ecl_engine import run_evidence_challenge_loop
from app.services.report_service import build_report_summary, generate_case_pdf
from app.services.seed import record_audit

router = APIRouter(prefix="/cases/{case_id}", tags=["investigation"])


@router.get("/timeline")
def get_timeline(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    events = db.query(Event).filter(Event.case_id == case_id).all()
    return [
        {
            "id": e.id,
            "event_time": e.event_time,
            "title": e.title,
            "details": e.details,
            "source_ref": e.source_ref,
            "verified": e.verified,
        }
        for e in events
    ]


@router.post("/timeline", status_code=status.HTTP_201_CREATED)
def add_timeline_event(
    case_id: str,
    payload: EventCreate,
    user: User = Depends(require_roles("admin", "investigator", "reviewer")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    ev = Event(
        case_id=case_id,
        event_time=payload.event_time,
        title=payload.title,
        details=payload.details,
        source_ref=payload.source_ref or "Investigator Entry",
        verified=True,
    )
    db.add(ev)
    record_audit(db, action="timeline_event_added", actor_id=user.id, case_id=case_id, target_type="event", target_id=ev.id)
    db.commit()
    db.refresh(ev)
    return {"id": ev.id, "event_time": ev.event_time, "title": ev.title, "verified": ev.verified}


@router.get("/intelligence")
def get_intelligence(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    entities = db.query(Entity).filter(Entity.case_id == case_id).all()
    claims = db.query(Claim).filter(Claim.case_id == case_id).all()
    tracks = db.query(TrackObservation).filter(TrackObservation.case_id == case_id).all()
    return {
        "entities": [
            {"id": e.id, "name": e.name, "category": e.category, "mentions": e.mentions}
            for e in entities
        ],
        "claims": [
            {"id": c.id, "statement": c.statement, "source_ref": c.source_ref, "confidence": c.confidence}
            for c in claims
        ],
        "track_observations": [
            {
                "id": t.id,
                "track_id": t.track_id,
                "label": t.label,
                "time_range": t.time_range,
                "confidence": t.confidence,
                "summary": t.summary,
            }
            for t in tracks
        ],
    }


@router.get("/ecl")
def get_ecl(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    case = require_case_access(case_id, user, db)
    challenges = db.query(ChallengeResult).filter(ChallengeResult.case_id == case_id).all()
    reviews = (
        db.query(Review)
        .filter(Review.case_id == case_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    latest_review_by_cid: dict[str, Review] = {}
    for r in reviews:
        if r.challenge_id not in latest_review_by_cid:
            latest_review_by_cid[r.challenge_id] = r

    conflicts = db.query(Conflict).filter(Conflict.case_id == case_id).all()
    gaps = db.query(EvidenceGap).filter(EvidenceGap.case_id == case_id).all()
    hypotheses = db.query(Hypothesis).filter(Hypothesis.case_id == case_id).all()
    return {
        "context_outdated": bool(case.context_outdated),
        "challenges": [
            {
                "id": c.id,
                "kind": c.kind,
                "severity": c.severity,
                "title": c.title,
                "description": c.description,
                "evidence_refs": json.loads(c.evidence_refs_json),
                "status": c.status,
                "latest_review": (
                    {
                        "id": latest_review_by_cid[c.id].id,
                        "decision": latest_review_by_cid[c.id].decision,
                        "edited_summary": latest_review_by_cid[c.id].edited_summary,
                        "note": latest_review_by_cid[c.id].note,
                        "reviewer_id": latest_review_by_cid[c.id].reviewer_id,
                        "created_at": latest_review_by_cid[c.id].created_at,
                    }
                    if c.id in latest_review_by_cid
                    else None
                ),
            }
            for c in challenges
        ],
        "conflicts": [{"id": x.id, "title": x.title, "severity": x.severity} for x in conflicts],
        "evidence_gaps": [{"id": g.id, "title": g.title, "status": g.status} for g in gaps],
        "hypotheses": [{"id": h.id, "statement": h.statement, "confidence": h.confidence} for h in hypotheses],
    }


@router.post("/ecl/challenges/{challenge_id}/review")
def review_challenge(
    case_id: str,
    challenge_id: str,
    payload: ChallengeReviewRequest,
    user: User = Depends(require_roles("admin", "investigator", "reviewer")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    challenge = (
        db.query(ChallengeResult)
        .filter(ChallengeResult.id == challenge_id, ChallengeResult.case_id == case_id)
        .first()
    )
    if challenge is None:
        raise HTTPException(status_code=404, detail="Challenge result not found")

    # Preserve original AI finding immutably; store human decision separately in Review
    review = Review(
        case_id=case_id,
        challenge_id=challenge.id,
        reviewer_id=user.id,
        decision=payload.decision,
        edited_summary=payload.edited_summary.strip(),
        note=payload.note.strip(),
    )
    db.add(review)
    db.flush()
    record_audit(
        db,
        action="human_review_recorded",
        actor_id=user.id,
        case_id=case_id,
        target_type="review",
        target_id=review.id,
        details=f"challenge={challenge.id},decision={payload.decision}",
    )
    db.commit()
    db.refresh(review)
    return {
        "review_id": review.id,
        "challenge_id": challenge.id,
        "decision": review.decision,
        "edited_summary": review.edited_summary,
        "note": review.note,
        "original_title": challenge.title,
        "original_description": challenge.description,
    }


@router.post("/ecl/run", status_code=status.HTTP_201_CREATED)
def execute_ecl(
    case_id: str,
    payload: EclRunRequest,
    user: User = Depends(require_roles("admin", "investigator", "reviewer")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    return run_evidence_challenge_loop(db, case_id, payload.hypothesis, user.id)


@router.get("/ecl/history")
def get_ecl_history(
    case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    require_case_access(case_id, user, db)
    runs = (
        db.query(AnalysisRun)
        .filter(AnalysisRun.case_id == case_id, AnalysisRun.run_type == "ecl_hypothesis")
        .order_by(AnalysisRun.version.desc())
        .all()
    )
    return [
        {
            "run_id": r.id,
            "version": r.version,
            "hypothesis": r.hypothesis_text,
            "started_at": r.started_at,
            "result": json.loads(r.result_json or "{}"),
        }
        for r in runs
    ]


@router.get("/assistant/status")
def assistant_status(
    case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    case = require_case_access(case_id, user, db)
    return get_assistant_status(db, case)


@router.post("/query", response_model=QueryResponse)
def query_case(
    case_id: str,
    payload: QueryRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    case = require_case_access(case_id, user, db)
    return answer_case_question(db, case, user.id, payload.question)


@router.get("/reports/summary")
def report_summary(
    case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    case = require_case_access(case_id, user, db)
    return build_report_summary(db, case)


@router.get("/reports/pdf")
def download_report_pdf(
    case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    case = require_case_access(case_id, user, db)
    pdf_bytes = generate_case_pdf(db, case, user.id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{case.code}-report.pdf"'},
    )
