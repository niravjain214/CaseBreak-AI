
import hashlib
import json
import re
import uuid
from io import BytesIO
from pathlib import Path

import pymupdf
import pandas as pd
from docx import Document as DocxDocument

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.entities import DocumentPage, Evidence


ALLOWED_TYPES = {"document", "tabular", "image", "video"}

SUPPORTED_DOCUMENT_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".csv",
    ".xlsx",
    ".txt",
}


def _safe_filename(name: str) -> str:
    base = Path(name or "evidence.bin").name
    return re.sub(r"[^A-Za-z0-9._-]", "_", base)[:120]


def _extract_pdf(raw_bytes: bytes) -> list[dict]:
    """Extract text from each PDF page."""
    sections = []

    with pymupdf.open(stream=raw_bytes, filetype="pdf") as pdf:
        for page_number, page in enumerate(pdf, start=1):
            text = page.get_text("text").strip()

            sections.append({
                "page_number": page_number,
                "section_name": f"Page {page_number}",
                "text": text,
            })

    return sections


def _extract_docx(raw_bytes: bytes) -> list[dict]:
    """Extract DOCX paragraphs and tables as one logical section."""
    document = DocxDocument(BytesIO(raw_bytes))
    parts = []

    for paragraph in document.paragraphs:
        value = paragraph.text.strip()
        if value:
            parts.append(value)

    for table_index, table in enumerate(document.tables, start=1):
        parts.append(f"Table {table_index}")

        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells]
            parts.append(" | ".join(cells))

    return [{
        "page_number": 1,
        "section_name": "Document content",
        "text": "\n".join(parts).strip(),
    }]


def _extract_csv(raw_bytes: bytes) -> list[dict]:
    """Extract CSV headers and rows."""
    dataframe = pd.read_csv(BytesIO(raw_bytes))

    return [{
        "page_number": 1,
        "section_name": "CSV data",
        "text": dataframe.to_string(index=False),
    }]


def _extract_xlsx(raw_bytes: bytes) -> list[dict]:
    """Extract each Excel worksheet as a logical section."""
    workbook = pd.ExcelFile(BytesIO(raw_bytes), engine="openpyxl")
    sections = []

    for sheet_index, sheet_name in enumerate(workbook.sheet_names, start=1):
        dataframe = pd.read_excel(
            workbook,
            sheet_name=sheet_name,
            engine="openpyxl",
        )

        sheet_text = (
            f"Worksheet: {sheet_name}\n"
            f"{dataframe.to_string(index=False)}"
        )

        sections.append({
            "page_number": sheet_index,
            "section_name": sheet_name,
            "text": sheet_text,
        })

    return sections


def _extract_txt(raw_bytes: bytes) -> list[dict]:
    """Extract plain text with a controlled decoding fallback."""
    text = raw_bytes.decode("utf-8-sig", errors="replace").strip()

    return [{
        "page_number": 1,
        "section_name": "Text content",
        "text": text,
    }]


def _extract_document(raw_bytes: bytes, extension: str) -> list[dict]:
    """Choose the appropriate parser based on file extension."""
    if extension == ".pdf":
        return _extract_pdf(raw_bytes)

    if extension == ".docx":
        return _extract_docx(raw_bytes)

    if extension == ".csv":
        return _extract_csv(raw_bytes)

    if extension == ".xlsx":
        return _extract_xlsx(raw_bytes)

    if extension == ".txt":
        return _extract_txt(raw_bytes)

    raise ValueError(
        f"Unsupported document extension: {extension}"
    )


async def save_evidence_with_integrity(
    case_id: str, file: UploadFile, media_type: str
) -> dict:
    raw_bytes = await file.read()

    sha256_hash = hashlib.sha256(raw_bytes).hexdigest()
    safe_name = _safe_filename(file.filename or "upload.bin")
    extension = Path(safe_name).suffix.lower()
    evidence_id = str(uuid.uuid4())

    originals_dir = Path(settings.upload_dir) / "originals" / case_id
    derivatives_dir = Path(settings.upload_dir) / "derivatives" / case_id

    originals_dir.mkdir(parents=True, exist_ok=True)
    derivatives_dir.mkdir(parents=True, exist_ok=True)

    # Preserve the original uploaded bytes without modification.
    original_path = originals_dir / f"{evidence_id}_{safe_name}"
    original_path.write_bytes(raw_bytes)

    extracted_sections = []
    extraction_status = "not_applicable"
    extraction_error = None

    if media_type in {"document", "tabular"}:
        if extension not in SUPPORTED_DOCUMENT_EXTENSIONS:
            extraction_status = "unsupported_format"
        else:
            try:
                extracted_sections = _extract_document(
                    raw_bytes,
                    extension,
                )

                has_text = any(
                    section["text"].strip()
                    for section in extracted_sections
                )

                if has_text:
                    extraction_status = "completed"
                elif extension == ".pdf":
                    extraction_status = "ocr_required"
                else:
                    extraction_status = "empty"

            except Exception as exc:
                # Keep the original evidence even if extraction fails.
                extraction_status = "failed"
                extraction_error = str(exc)

    preview_text = "\n\n".join(
        section["text"]
        for section in extracted_sections
        if section["text"]
    )[:4000]

    derivative_path = derivatives_dir / f"{evidence_id}_processed.json"

    derivative_payload = {
        "evidence_id": evidence_id,
        "case_id": case_id,
        "filename": safe_name,
        "media_type": media_type,
        "sha256_hash": sha256_hash,
        "extraction_status": extraction_status,
        "extraction_error": extraction_error,
        "extracted_sections": extracted_sections,
        "preview_text": preview_text,
    }

    derivative_path.write_text(
        json.dumps(derivative_payload, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    summary = (
        f"Extracted {len(preview_text)} characters from {safe_name} "
        f"(SHA-256 {sha256_hash[:12]}...)."
        if preview_text
        else f"Saved {safe_name}; extraction status: {extraction_status}."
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
        "extracted_sections": extracted_sections,
        "extraction_status": extraction_status,
        "summary": summary,
    }


def validate_ai_references(
    db: Session, case_id: str, candidate_refs: list[str]
) -> tuple[list[str], list[str]]:
    """Verify every AI-cited evidence ID or filename exists in the DB for this case."""
    rows = (
        db.query(Evidence.id, Evidence.filename)
        .filter(Evidence.case_id == case_id)
        .all()
    )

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


def index_text_page(
    db: Session,
    case_id: str,
    evidence_id: str,
    text: str,
    page_number: int = 1,
) -> None:
    """Index one source-linked page or logical document section."""
    if text and text.strip():
        db.add(
            DocumentPage(
                case_id=case_id,
                evidence_id=evidence_id,
                page_number=page_number,
                text_content=text.strip(),
            )
        )
