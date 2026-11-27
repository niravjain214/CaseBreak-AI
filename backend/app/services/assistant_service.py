from __future__ import annotations

import json
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import (
    AnalysisRun,
    AssistantSession,
    Case,
    ChallengeResult,
    Claim,
    DocumentPage,
    Event,
    Evidence,
    EvidenceGap,
    TrackObservation,
)
from app.services.evidence_service import validate_ai_references
from app.services.seed import record_audit


def get_assistant_status(db: Session, case: Case) -> dict:
    completed_run = (
        db.query(AnalysisRun)
        .filter(AnalysisRun.case_id == case.id, AnalysisRun.status == "completed")
        .order_by(AnalysisRun.started_at.desc())
        .first()
    )
    return {
        "case_id": case.id,
        "unlocked": completed_run is not None,
        "context_outdated": bool(case.context_outdated),
        "latest_analysis_version": completed_run.version if completed_run else None,
        "message": (
            "Assistant locked until initial analysis completes."
            if completed_run is None
            else (
                "New evidence arrived; re-run analysis to refresh context."
                if case.context_outdated
                else "Assistant ready with current case context."
            )
        ),
    }


def _score_match(query_tokens: set[str], text: str) -> int:
    if not query_tokens:
        return 1
    words = {w.strip(".,!?:;()[]{}\"'").lower() for w in text.split()}
    return len(query_tokens & words)


def answer_case_question(
    db: Session, case: Case, user_id: str, question: str
) -> dict:
    status_info = get_assistant_status(db, case)
    if not status_info["unlocked"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Investigation Assistant is locked until initial analysis completes.",
        )

    ev_by_id = {e.id: e for e in db.query(Evidence).filter(Evidence.case_id == case.id).all()}
    pages = db.query(DocumentPage).filter(DocumentPage.case_id == case.id).all()
    claims = db.query(Claim).filter(Claim.case_id == case.id).all()
    tracks = db.query(TrackObservation).filter(TrackObservation.case_id == case.id).all()
    events = db.query(Event).filter(Event.case_id == case.id).all()
    gaps = db.query(EvidenceGap).filter(EvidenceGap.case_id == case.id).all()
    findings = db.query(ChallengeResult).filter(ChallengeResult.case_id == case.id).all()

    q_tokens = {
        w.strip(".,!?:;()[]{}\"'").lower()
        for w in question.split()
        if len(w.strip(".,!?:;()[]{}\"'")) > 2
    }

    candidates: list[tuple[int, dict]] = []

    for p in pages:
        ev = ev_by_id.get(p.evidence_id)
        if ev is None:
            continue
        score = _score_match(q_tokens, f"{ev.filename} {p.text_content}")
        if score > 0:
            candidates.append(
                (
                    score,
                    {
                        "id": p.id,
                        "kind": "document",
                        "evidence_id": ev.id,
                        "label": ev.filename,
                        "location": f"page {p.page_number}",
                        "excerpt": p.text_content[:240],
                    },
                )
            )

    for c in claims:
        ev = ev_by_id.get(c.evidence_id)
        score = _score_match(q_tokens, c.statement)
        if score > 0 and ev is not None:
            candidates.append(
                (
                    score,
                    {
                        "id": c.id,
                        "kind": "claim",
                        "evidence_id": ev.id,
                        "label": ev.filename,
                        "location": c.source_ref or "claim",
                        "excerpt": c.statement,
                    },
                )
            )

    for t in tracks:
        ev = ev_by_id.get(t.evidence_id)
        score = _score_match(q_tokens, f"{t.label} {t.summary} {t.time_range}")
        if score > 0 and ev is not None:
            candidates.append(
                (
                    score,
                    {
                        "id": t.id,
                        "kind": "video",
                        "evidence_id": ev.id,
                        "label": ev.filename,
                        "location": t.time_range,
                        "excerpt": t.summary,
                    },
                )
            )

    for ev_row in events:
        score = _score_match(q_tokens, f"{ev_row.title} {ev_row.details} {ev_row.event_time}")
        if score > 0:
            candidates.append(
                (
                    score,
                    {
                        "id": ev_row.id,
                        "kind": "timeline",
                        "evidence_id": ev_row.evidence_id or "",
                        "label": ev_row.source_ref or ev_row.title,
                        "location": ev_row.event_time,
                        "excerpt": f"{ev_row.title}: {ev_row.details}".strip(": "),
                    },
                )
            )

    for f in findings:
        score = _score_match(q_tokens, f"{f.title} {f.description}")
        if score > 0:
            candidates.append(
                (
                    score,
                    {
                        "id": f.id,
                        "kind": "finding",
                        "evidence_id": "",
                        "label": f"ECL ({f.status})",
                        "location": f.kind,
                        "excerpt": f"{f.title}: {f.description}",
                    },
                )
            )

    for g in gaps:
        score = _score_match(q_tokens, f"{g.title} {g.description}")
        if score > 0:
            candidates.append(
                (
                    score,
                    {
                        "id": g.id,
                        "kind": "gap",
                        "evidence_id": "",
                        "label": "Evidence Gap",
                        "location": g.status,
                        "excerpt": f"{g.title}: {g.description}",
                    },
                )
            )

    candidates.sort(key=lambda pair: pair[0], reverse=True)
    top_citations = [item for _, item in candidates[:5]]

    # Validate evidence_ids strictly against the DB for this case
    raw_ev_refs = [c["evidence_id"] for c in top_citations if c.get("evidence_id")]
    validated_refs, rejected_refs = validate_ai_references(db, case.id, raw_ev_refs)
    valid_set = set(validated_refs)
    top_citations = [
        c for c in top_citations if not c.get("evidence_id") or c["evidence_id"] in valid_set
    ]

    if not top_citations:
        answer_state = "insufficient_information"
        answer = (
            "Insufficient information in the current case records to answer this question. "
            "No matching documents, video observations, timeline events, or findings were found."
        )
    else:
        answer_state = "outdated_context" if case.context_outdated else "grounded"
        answer = ""
        if settings.gemini_api_key and not settings.gemini_api_key.startswith("your_"):
            try:
                from google import genai  # type: ignore

                client = genai.Client(api_key=settings.gemini_api_key)
                context_block = "\n".join(
                    f"- [{c['label']} | {c['location']}]: {c['excerpt']}" for c in top_citations
                )
                prompt = (
                    "Answer the investigator's question using ONLY the retrieved case sources below. "
                    "Cite sources inline as [label | location]. If sources are insufficient, explicitly "
                    "say so and NEVER invent facts.\n"
                    f"Sources:\n{context_block}\n\nQuestion: {question}"
                )
                resp = client.models.generate_content(model=settings.gemini_model, contents=prompt)
                answer = (resp.text or "").strip()
            except Exception:
                answer = ""

        if not answer:
            bullet_summary = "; ".join(
                f"[{c['label']} | {c['location']}] {c['excerpt']}" for c in top_citations[:3]
            )
            answer = f"Based on case records: {bullet_summary}."

    session = AssistantSession(
        case_id=case.id,
        user_id=user_id,
        question=question,
        answer=answer,
        validated_refs_json=json.dumps(validated_refs),
    )
    db.add(session)
    record_audit(
        db,
        action="assistant_query",
        actor_id=user_id,
        case_id=case.id,
        target_type="assistant_session",
        target_id=session.id,
        details=f"state={answer_state}",
    )
    db.commit()
    db.refresh(session)

    return {
        "answer": answer,
        "answer_state": answer_state,
        "context_outdated": bool(case.context_outdated),
        "citations": top_citations,
        "validated_references": validated_refs,
        "rejected_references": rejected_refs,
        "session_id": session.id,
    }
