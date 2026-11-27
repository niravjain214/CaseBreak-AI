from __future__ import annotations

import io
from xml.sax.saxutils import escape
from reportlab.lib import styles
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer
from sqlalchemy.orm import Session

from app.models.entities import (
    AnalysisRun,
    AuditLog,
    Case,
    ChallengeResult,
    Event,
    Evidence,
    Review,
    TrackObservation,
)
from app.services.seed import record_audit

def safe_pdf_text(value, fallback="Not provided"):
    """Escape dynamic text before inserting it into a ReportLab Paragraph."""
    if value is None or value == "":
        return escape(fallback)
    return escape(str(value))




def build_report_summary(db: Session, case: Case) -> dict:
    evidence = db.query(Evidence).filter(Evidence.case_id == case.id).all()
    events = db.query(Event).filter(Event.case_id == case.id).all()
    tracks = db.query(TrackObservation).filter(TrackObservation.case_id == case.id).all()
    challenges = db.query(ChallengeResult).filter(ChallengeResult.case_id == case.id).all()
    reviews = (
        db.query(Review)
        .filter(Review.case_id == case.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    runs = (
        db.query(AnalysisRun)
        .filter(AnalysisRun.case_id == case.id, AnalysisRun.run_type == "ecl_hypothesis")
        .order_by(AnalysisRun.version.desc())
        .all()
    )
    audits = (
        db.query(AuditLog)
        .filter(AuditLog.case_id == case.id)
        .order_by(AuditLog.created_at.desc())
        .limit(25)
        .all()
    )

    latest_review_by_cid: dict[str, Review] = {}
    for r in reviews:
        if r.challenge_id not in latest_review_by_cid:
            latest_review_by_cid[r.challenge_id] = r

    return {
        "case": {
            "id": case.id,
            "code": case.code,
            "title": case.title,
            "description": case.description,
            "status": case.status,
            "context_outdated": bool(case.context_outdated),
        },
        "evidence": [
            {
                "id": e.id,
                "filename": e.filename,
                "media_type": e.media_type,
                "sha256_hash": e.sha256_hash,
                "summary": e.extracted_summary,
            }
            for e in evidence
        ],
        "timeline": [
            {
                "id": t.id,
                "event_time": t.event_time,
                "title": t.title,
                "source_ref": t.source_ref,
            }
            for t in events
        ],
        "video_observations": [
            {
                "id": tr.id,
                "evidence_id": tr.evidence_id,
                "time_range": tr.time_range,
                "summary": tr.summary,
            }
            for tr in tracks
        ],
        "findings": [
            {
                "id": c.id,
                "original_title": c.title,
                "original_description": c.description,
                "human_decision": (
                    {
                        "decision": latest_review_by_cid[c.id].decision,
                        "edited_summary": latest_review_by_cid[c.id].edited_summary,
                        "note": latest_review_by_cid[c.id].note,
                    }
                    if c.id in latest_review_by_cid
                    else None
                ),
            }
            for c in challenges
        ],
        "analysis_versions": [
            {"version": r.version, "hypothesis": r.hypothesis_text, "status": r.status}
            for r in runs
        ],
        "audit_count": len(audits),
    }


def generate_case_pdf(db: Session, case: Case, actor_id: str) -> bytes:
    summary = build_report_summary(db, case)
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=letter, title=f"CASEBREAK AI - {case.code}")
    styles = getSampleStyleSheet()
    story = [
            Paragraph(f"CASEBREAK AI Investigation Brief: {safe_pdf_text(case.code)}", styles["Title"]),
    Paragraph(
        f"{safe_pdf_text(case.title)} (Status: {safe_pdf_text(case.status)})",
        styles["Heading2"],
    ),
    Paragraph(safe_pdf_text(case.description), styles["BodyText"]),
        Spacer(1, 10),
        Paragraph(
            f"Context Outdated by New Evidence: {'Yes' if summary['case']['context_outdated'] else 'No'}",
            styles["BodyText"],
        ),
        Spacer(1, 12),
        Paragraph("Source-Linked Evidence Inventory", styles["Heading3"]),
    ]

    for ev in summary["evidence"]:
        story.append(
            Paragraph(
                f"- <b>{safe_pdf_text(ev['filename'])}</b> "
                f"({safe_pdf_text(ev['media_type'])}) | "
                f"SHA-256: {safe_pdf_text(ev['sha256_hash'][:16])}... "
                f"- {safe_pdf_text(ev['summary'])}",
                styles["BodyText"],
            )
        )

    story.append(Spacer(1, 10))
    story.append(Paragraph("Timeline Events", styles["Heading3"]))
    for tl in summary["timeline"]:
        story.append(
            Paragraph(
            f"- <b>{safe_pdf_text(tl['event_time'])}</b> "
            f"- {safe_pdf_text(tl['title'])} "
            f"[Source: {safe_pdf_text(tl['source_ref'])}]",
            styles["BodyText"],
        )
    )

    story.append(Spacer(1, 10))
    story.append(Paragraph("Video Observations", styles["Heading3"]))
    for vo in summary["video_observations"]:
        story.append(
            Paragraph(
                f"- <b>{safe_pdf_text(vo['time_range'])}</b> "
                f"- {safe_pdf_text(vo['summary'])} "
                f"[Evidence ID: {safe_pdf_text(vo['evidence_id'])}]",
                styles["BodyText"],
            )
        )

    story.append(Spacer(1, 10))
    story.append(Paragraph("Immutable AI Findings & Human Review Decisions", styles["Heading3"]))
    for f in summary["findings"]:
        hd = f["human_decision"]
        if hd:
            hd_text = (
                f"Human Decision: <b>{safe_pdf_text(hd['decision'])}</b>"
                + (
                    f" (Edited: {safe_pdf_text(hd['edited_summary'])})"
                    if hd["edited_summary"]
                    else ""
                )
                + (
                    f" - Note: {safe_pdf_text(hd['note'])}"
                    if hd["note"]
                    else ""
                )
            )
        else:
            hd_text = "Human Decision: Pending Review"

        story.append(
            Paragraph(
                f"- <b>[AI Original]</b> "
                f"{safe_pdf_text(f['original_title'])}: "
                f"{safe_pdf_text(f['original_description'])}<br/>"
                f"{hd_text}",
                styles["BodyText"],
            )
        )

    story.append(Spacer(1, 10))
    story.append(
        Paragraph(
            f"Analysis Versions Recorded: {len(summary['analysis_versions'])} | Audit Trail Entries: {summary['audit_count']}",
            styles["BodyText"],
        )
    )

    doc.build(story)
    record_audit(
        db,
        action="report_generated",
        actor_id=actor_id,
        case_id=case.id,
        target_type="report",
        target_id=case.id,
        details="format=pdf",
    )
    db.commit()
    return buf.getvalue()
