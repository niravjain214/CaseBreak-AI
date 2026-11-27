
from io import BytesIO

import pandas as pd
import pymupdf
from docx import Document

from app.services.evidence_service import (
    _extract_pdf,
    _extract_docx,
    _extract_csv,
    _extract_xlsx,
    _extract_txt,
)


def test_extract_pdf():
    pdf = pymupdf.open()
    page = pdf.new_page()
    page.insert_text((72, 72), "CASEBREAK PDF TEST")
    raw = pdf.tobytes()
    pdf.close()

    result = _extract_pdf(raw)

    assert len(result) == 1
    assert result[0]["page_number"] == 1
    assert "CASEBREAK PDF TEST" in result[0]["text"]


def test_extract_docx():
    document = Document()
    document.add_paragraph("CASEBREAK DOCX TEST")

    buffer = BytesIO()
    document.save(buffer)

    result = _extract_docx(buffer.getvalue())

    assert len(result) == 1
    assert "CASEBREAK DOCX TEST" in result[0]["text"]


def test_extract_csv():
    raw = b"Timestamp,Event\n21:15,Door opened\n"

    result = _extract_csv(raw)

    assert len(result) == 1
    assert "Timestamp" in result[0]["text"]
    assert "Door opened" in result[0]["text"]


def test_extract_xlsx():
    buffer = BytesIO()

    with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
        pd.DataFrame({
            "Credential": ["A"],
            "Event": ["Door opened"],
        }).to_excel(
            writer,
            sheet_name="AccessLog",
            index=False,
        )

    result = _extract_xlsx(buffer.getvalue())

    assert len(result) == 1
    assert result[0]["section_name"] == "AccessLog"
    assert "Door opened" in result[0]["text"]


def test_extract_txt():
    raw = b"CASEBREAK TXT TEST"

    result = _extract_txt(raw)

    assert "CASEBREAK TXT TEST" in result[0]["text"]
