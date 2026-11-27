from __future__ import annotations

import json
from typing import Literal

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import (
    AnalysisRun,
    Camera,
    Case,
    ChallengeResult,
    Claim,
    Entity,
    Evidence,
    EvidenceGap,
    Event,
    Hypothesis,
    TrackObservation,
    VideoAnnotation,
)
from app.services.seed import record_audit
from app.services.temporal_engine import compare_temporal_events, normalize_timestamp

SemanticClass = Literal[
    "compatible",
    "potentially_conflicting",
    "unrelated",
    "insufficient_information",
]

VALID_SEMANTIC_CLASSES = {
    "compatible",
    "potentially_conflicting",
    "unrelated",
    "insufficient_information",
}


FAST_GEMINI_MODELS = ("gemini-3.5-flash-lite", "gemini-3.8-flash")
REASONING_GEMINI_MODELS = ("gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash-lite")


def generate_gemini_text(prompt: str, models: tuple[str, ...] = FAST_GEMINI_MODELS) -> str:
    """Call Gemini across ordered fallback models when GEMINI_API_KEY is configured."""
    if not settings.gemini_api_key or settings.gemini_api_key.startswith("your_"):
        return ""
    try:
        from google import genai  # type: ignore
        from google.genai import types  # type: ignore

        client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options=types.HttpOptions(timeout=15000),
        )
        candidates = (
            (settings.gemini_model, *models)
            if settings.gemini_model and settings.gemini_model != "gemini-2.5-flash" and settings.gemini_model not in models
            else models
        )
        for model_name in candidates:
            try:
                resp = client.models.generate_content(model=model_name, contents=prompt)
                text = (resp.text or "").strip()
                if text:
                    return text
            except Exception:
                continue
    except Exception:
        return ""
    return ""


def classify_claim_pair(claim_a: str, claim_b: str) -> dict:
    """Classify two claims neutrally without inferring guilt, deception, or criminal intent."""
    a_low = claim_a.lower()
    b_low = claim_b.lower()

    if not a_low.strip() or not b_low.strip():
        return {"classification": "insufficient_information", "rationale": "Empty claim text."}

    prompt = (
        "Compare these two factual case statements. Respond with JSON keys "
        "'classification' (one of: compatible, potentially_conflicting, unrelated, "
        "insufficient_information) and 'rationale' (1 neutral sentence; NEVER infer guilt, "
        "deception, identity, or criminal intent).\n"
        f"Statement A: {claim_a}\nStatement B: {claim_b}"
    )
    raw = generate_gemini_text(prompt, models=FAST_GEMINI_MODELS)
    if raw:
        try:
            parsed = json.loads(raw.strip("`json").strip("`"))
            cls = parsed.get("classification", "insufficient_information")
            if cls in VALID_SEMANTIC_CLASSES:
                return {"classification": cls, "rationale": str(parsed.get("rationale", ""))}
        except Exception:
            pass

    # Deterministic neutral fallback
    tokens_a = {w for w in a_low.replace(".", "").split() if len(w) > 3}
    tokens_b = {w for w in b_low.replace(".", "").split() if len(w) > 3}
    overlap = tokens_a & tokens_b

    negation_mismatch = ("zero" in a_low or "no " in a_low or "locked" in a_low) and (
        "observed" in b_low or "moved" in b_low or "entered" in b_low or "transfer" in b_low
    )
    if negation_mismatch:
        return {
            "classification": "potentially_conflicting",
            "rationale": "One record states no activity while another records activity in the same context; requires verification.",
        }
    if len(overlap) >= 2:
        return {
            "classification": "compatible",
            "rationale": f"Statements share contextual terms ({', '.join(sorted(overlap)[:3])}) without direct conflict.",
        }
    if not overlap:
        return {
            "classification": "unrelated",
            "rationale": "Statements reference distinct subjects or records.",
        }
    return {
        "classification": "insufficient_information",
        "rationale": "Limited overlap; additional corroborating records are needed.",
    }


def detect_evidence_gaps(db: Session, case_id: str) -> list[dict]:
    gaps: list[dict] = []
    ev_items = db.query(Evidence).filter(Evidence.case_id == case_id).all()
    cameras = db.query(Camera).filter(Camera.case_id == case_id).all()
    annotations = db.query(VideoAnnotation).filter(VideoAnnotation.case_id == case_id).all()
    events = db.query(Event).filter(Event.case_id == case_id).all()

    for ev in ev_items:
        if ev.status != "completed":
            gaps.append(
                {
                    "gap_type": "incomplete_evidence",
                    "title": f"Incomplete processing for {ev.filename}",
                    "description": f"Evidence status is '{ev.status}'; outputs may be partial.",
                    "source_references": [ev.filename],
                }
            )

    for cam in cameras:
        if cam.clock_offset_seconds is None:
            gaps.append(
                {
                    "gap_type": "unknown_clock_offset",
                    "title": f"Unknown clock offset on camera '{cam.name}'",
                    "description": "Camera clock offset is uncalibrated; timestamp deltas cannot be treated as exact.",
                    "source_references": [cam.name],
                }
            )

    for ann in annotations:
        if ann.verification_status != "Verified":
            gaps.append(
                {
                    "gap_type": "unverified_identity",
                    "title": f"Unverified annotation '{ann.identity_label}'",
                    "description": f"Annotation status is '{ann.verification_status}' (source: {ann.source_reference}).",
                    "source_references": [ann.source_reference],
                }
            )

    has_video = any(e.media_type == "video" for e in ev_items)
    has_doc = any(e.media_type in {"document", "tabular"} for e in ev_items)
    if has_video and not has_doc:
        gaps.append(
            {
                "gap_type": "missing_records",
                "title": "No supporting document or access-log records",
                "description": "Video observations exist without corroborating logs or manifests.",
                "source_references": [],
            }
        )
    if not events:
        gaps.append(
            {
                "gap_type": "missing_records",
                "title": "No timeline events recorded",
                "description": "Add or extract timestamped events to enable temporal comparison.",
                "source_references": [],
            }
        )
    return gaps


def _synthesize_ecl_guidance(
    hypothesis: str,
    supporting: list[dict],
    conflicts: list[dict],
    gaps: list[dict],
) -> tuple[list[str], list[str]]:
    """Generate neutral alternative explanations and next checks via Gemini with safe fallback."""
    default_alts = [
        "Recorded activity may represent an authorized or rescheduled operational transfer not yet reflected in the filing.",
        "Timestamp differences across independent logs and video feeds may result from uncalibrated clock offsets.",
    ]
    default_checks = [
        "Verify camera clock offsets against an authoritative NTP or access-control time source.",
        "Confirm any Unverified or Disputed human annotations with independent shift/badge logs.",
    ]
    if gaps:
        default_checks.append(f"Resolve {len(gaps)} identified evidence gap(s) before concluding.")

    prompt = (
        "Given an investigation hypothesis, potential conflicts, and evidence gaps, respond with JSON keys "
        "'alternative_explanations' (2-3 neutral, non-accusatory strings) and 'recommended_next_checks' "
        "(2-3 concrete verification steps). NEVER infer guilt or criminal intent.\n"
        f"Hypothesis: {hypothesis}\n"
        f"Supporting count: {len(supporting)}\n"
        f"Conflicts: {[c['summary'] for c in conflicts[:4]]}\n"
        f"Gaps: {[g['title'] for g in gaps[:4]]}"
    )
    raw = generate_gemini_text(prompt, models=REASONING_GEMINI_MODELS)
    if raw:
        try:
            parsed = json.loads(raw.strip("`json").strip("`"))
            alts = [str(x).strip() for x in parsed.get("alternative_explanations", []) if str(x).strip()]
            checks = [str(x).strip() for x in parsed.get("recommended_next_checks", []) if str(x).strip()]
            if alts and checks:
                return alts[:4], checks[:4]
        except Exception:
            pass
    return default_alts, default_checks


def run_evidence_challenge_loop(
    db: Session, case_id: str, hypothesis_text: str, actor_id: str
) -> dict:
    """Execute versioned Unified Intelligence + ECL with DB-validated IDs and source refs."""
    claims = db.query(Claim).filter(Claim.case_id == case_id).all()
    events = db.query(Event).filter(Event.case_id == case_id).all()
    tracks = db.query(TrackObservation).filter(TrackObservation.case_id == case_id).all()
    annotations = db.query(VideoAnnotation).filter(VideoAnnotation.case_id == case_id).all()
    ev_by_id = {e.id: e for e in db.query(Evidence).filter(Evidence.case_id == case_id).all()}
    cameras = db.query(Camera).filter(Camera.case_id == case_id).all()

    valid_claim_ids = {c.id for c in claims}
    valid_video_event_ids = {t.id for t in tracks} | {ev.id for ev in events}

    default_offset = next(
        (c.clock_offset_seconds for c in cameras if c.clock_offset_seconds is not None), 0
    )

    supporting_evidence: list[dict] = []
    potential_conflicts: list[dict] = []

    # Compare hypothesis against claims & video observations
    for c in claims:
        sem = classify_claim_pair(hypothesis_text, c.statement)
        src_name = ev_by_id[c.evidence_id].filename if c.evidence_id in ev_by_id else c.source_ref
        item = {
            "summary": f"Claim: {c.statement} ({sem['rationale']})",
            "classification": sem["classification"],
            "claim_ids": [c.id] if c.id in valid_claim_ids else [],
            "video_event_ids": [],
            "source_references": [src_name] if src_name else [],
        }
        if sem["classification"] == "potentially_conflicting":
            potential_conflicts.append(item)
        elif sem["classification"] == "compatible":
            supporting_evidence.append(item)

    for t in tracks:
        sem = classify_claim_pair(hypothesis_text, t.summary)
        src_name = ev_by_id[t.evidence_id].filename if t.evidence_id in ev_by_id else ""
        item = {
            "summary": f"Video Observation ({t.time_range}): {t.summary}",
            "classification": sem["classification"],
            "claim_ids": [],
            "video_event_ids": [t.id] if t.id in valid_video_event_ids else [],
            "source_references": [src_name] if src_name else [],
        }
        if sem["classification"] == "potentially_conflicting":
            potential_conflicts.append(item)
        else:
            supporting_evidence.append(item)

    # Cross-check claims vs tracks for potential conflicts (semantic + temporal)
    for c in claims:
        for t in tracks:
            sem = classify_claim_pair(c.statement, t.summary)
            if sem["classification"] == "potentially_conflicting":
                refs = []
                if c.evidence_id in ev_by_id:
                    refs.append(ev_by_id[c.evidence_id].filename)
                if t.evidence_id in ev_by_id and ev_by_id[t.evidence_id].filename not in refs:
                    refs.append(ev_by_id[t.evidence_id].filename)
                potential_conflicts.append(
                    {
                        "summary": f"'{c.statement}' vs '{t.summary}' — {sem['rationale']}",
                        "classification": "potentially_conflicting",
                        "claim_ids": [c.id],
                        "video_event_ids": [t.id],
                        "source_references": refs,
                    }
                )

    # Temporal comparison across absolute UTC events (never treating delta alone as contradiction)
    temporal_notes: list[dict] = []
    norm_events = [(ev, normalize_timestamp(ev.event_time, default_offset)) for ev in events]
    for i in range(len(norm_events)):
        for j in range(i + 1, len(norm_events)):
            ev_a, ts_a = norm_events[i]
            ev_b, ts_b = norm_events[j]
            cmp_res = compare_temporal_events(ts_a, ts_b)
            temporal_notes.append(
                {
                    "event_a": ev_a.title,
                    "event_b": ev_b.title,
                    "video_event_ids": [ev_a.id, ev_b.id],
                    "source_references": [r for r in [ev_a.source_ref, ev_b.source_ref] if r],
                    **cmp_res,
                }
            )

    gaps = detect_evidence_gaps(db, case_id)
    verified_anns = [a for a in annotations if a.verification_status == "Verified"]
    if verified_anns:
        supporting_evidence.append(
            {
                "summary": f"{len(verified_anns)} human-verified identity annotation(s) corroborate authorized records.",
                "classification": "compatible",
                "claim_ids": [],
                "video_event_ids": [],
                "source_references": [a.source_reference for a in verified_anns],
            }
        )

    alternative_explanations, recommended_next_checks = _synthesize_ecl_guidance(
        hypothesis_text, supporting_evidence, potential_conflicts, gaps
    )

    # Versioned storage
    last_ver = (
        db.query(AnalysisRun.version)
        .filter(AnalysisRun.case_id == case_id, AnalysisRun.run_type == "ecl_hypothesis")
        .order_by(AnalysisRun.version.desc())
        .first()
    )
    next_version = (last_ver[0] if last_ver else 0) + 1

    result_payload = {
        "version": next_version,
        "hypothesis": hypothesis_text,
        "supporting_evidence": supporting_evidence,
        "potential_conflicts": potential_conflicts,
        "unknown_information": gaps,
        "temporal_comparisons": temporal_notes,
        "alternative_explanations": alternative_explanations,
        "recommended_next_checks": recommended_next_checks,
    }

    db.add(Hypothesis(case_id=case_id, statement=hypothesis_text, confidence=0.5, status="evaluated"))
    for g in gaps:
        db.add(
            EvidenceGap(
                case_id=case_id,
                title=g["title"],
                description=g["description"],
                status="open",
            )
        )
    if potential_conflicts:
        db.add(
            ChallengeResult(
                case_id=case_id,
                kind="contradiction",
                severity="medium",
                title=f"ECL v{next_version}: {len(potential_conflicts)} potential conflict(s)",
                description=potential_conflicts[0]["summary"],
                evidence_refs_json=json.dumps(potential_conflicts[0]["source_references"]),
                status="open",
            )
        )

    run = AnalysisRun(
        case_id=case_id,
        run_type="ecl_hypothesis",
        version=next_version,
        hypothesis_text=hypothesis_text,
        result_json=json.dumps(result_payload),
        status="completed",
    )
    db.add(run)
    case_row = db.query(Case).filter(Case.id == case_id).first()
    if case_row:
        case_row.context_outdated = False
    db.flush()
    record_audit(
        db,
        action="ecl_analysis_run",
        actor_id=actor_id,
        case_id=case_id,
        target_type="analysis_run",
        target_id=run.id,
        details=f"version={next_version}",
    )
    db.commit()
    return {"run_id": run.id, **result_payload}
