import hashlib
import json
import re
import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import DocumentPage, Evidence

ALLOWED_TYPES = {"document", "tabular", "image", "video"}


def _safe_filename(name: str) -> str:
    base = Path(name or "evidence.bin").name
    return re.sub(r"[^A-Za-z0-9._-]", "_", base)[:120]


async def save_evidence_with_integrity(
    case_id: str, file: UploadFile, media_type: str
) -> dict:
    raw_bytes = await file.read()
    sha256_hash = hashlib.sha256(raw_bytes).hexdigest()
    safe_name = _safe_filename(file.filename or "upload.bin")
    evidence_id = str(uuid.uuid4())

    originals_dir = Path(settings.upload_dir) / "originals" / case_id
    derivatives_dir = Path(settings.upload_dir) / "derivatives" / case_id
    originals_dir.mkdir(parents=True, exist_ok=True)
    derivatives_dir.mkdir(parents=True, exist_ok=True)

    # Preserve original bytes untouched
    original_path = originals_dir / f"{evidence_id}_{safe_name}"
    original_path.write_bytes(raw_bytes)

    # Store processed derivative separately
    preview_text = ""
    if media_type in {"document", "tabular"}:
        preview_text = raw_bytes[:4000].decode("utf-8", errors="replace").strip()

    derivative_path = derivatives_dir / f"{evidence_id}_processed.json"
    derivative_payload = {
        "evidence_id": evidence_id,
        "case_id": case_id,
        "filename": safe_name,
        "media_type": media_type,
        "sha256_hash": sha256_hash,
        "preview_text": preview_text,
    }
    derivative_path.write_text(json.dumps(derivative_payload, indent=2), encoding="utf-8")

    summary = (
        f"Processed {safe_name} ({len(raw_bytes)} bytes, SHA-256 {sha256_hash[:12]}...)."
        if not preview_text
        else f"Extracted {len(preview_text)} chars from {safe_name} (SHA-256 {sha256_hash[:12]}...)."
    )

    return {
        "id": evidence_id,
        "filename": safe_name,
        "mime_type": file.content_type or "application/octet-stream",
        "file_size_bytes": len(raw_bytes),
        "sha256_hash": sha256_hash,
        "original_path": str(original_path),
        "derivative_path": str(derivative_path),
        "preview_text": preview_text,
        "summary": summary,
    }


def validate_ai_references(
    db: Session, case_id: str, candidate_refs: list[str]
) -> tuple[list[str], list[str]]:
    """Verify every AI-cited evidence ID or filename exists in the DB for this case."""
    rows = db.query(Evidence.id, Evidence.filename).filter(Evidence.case_id == case_id).all()
    valid_ids = {r.id for r in rows}
    valid_names = {r.filename: r.id for r in rows}

    validated: list[str] = []
    rejected: list[str] = []
    for ref in candidate_refs:
        if ref in valid_ids or ref in valid_names:
            if ref not in validated:
                validated.append(ref)
        else:
            rejected.append(ref)
    return validated, rejected


def index_text_page(db: Session, case_id: str, evidence_id: str, text: str) -> None:
    if text:
        db.add(
            DocumentPage(
                case_id=case_id,
                evidence_id=evidence_id,
                page_number=1,
                text_content=text,
            )
        )
