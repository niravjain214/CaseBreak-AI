# AI & Media Architecture — CASEBREAK AI

## 1. Design Goal
Combine multimodal evidence extraction (documents + video) with **Google Gemini** reasoning so every investigative insight traces back to a concrete fictional evidence item (document page, spreadsheet row, or video timestamp/track).

## 2. Processing Pipelines

```mermaid
flowchart LR
    Doc["PDF / DOCX / CSV / Image"] --> DParse["PyMuPDF / python-docx / Pandas / Tesseract"]
    Vid["Video / MediaMTX RTSP"] --> VParse["FFmpeg + OpenCV + YOLO + ByteTrack"]
    DParse --> Store[("SQLite Evidence & Chunks")]
    VParse --> Store
    Store --> Gemini["Google Gemini API"]
    Gemini --> Out["Grounded Q&A, Timeline, Contradictions"]
```

## 3. Document Intelligence
- **PyMuPDF (`fitz`):** Page-by-page text extraction for PDFs; renders scanned pages to images when text layer is empty.
- **Tesseract OCR:** Extracts text from scanned PDFs and image evidence.
- **python-docx:** Extracts paragraphs and tables from Word documents.
- **Pandas:** Parses CSV/XLSX logs (call records, financial ledgers, access logs) into structured summaries and searchable rows.

## 4. Video Intelligence
- **MediaMTX + FFmpeg:** Ingests live RTSP streams or normalizes uploaded video files.
- **OpenCV + YOLO + ByteTrack:** Detects objects/persons per sampled frame, assigns persistent track IDs across frames, and records timestamped sighting intervals + keyframe snapshots.

## 5. Google Gemini Integration
- **Grounded Case Q&A:** Retrieves relevant evidence excerpts/tracks for the active `case_id` and prompts Gemini to answer strictly from that context with `[evidence_id:ref]` citations.
- **Structured Extraction:** Generates chronological timeline events and flags cross-source contradictions (e.g., an access log timestamp conflicting with a witness statement or video track).
- **Safety:** All API keys stay in `.env`; only fictional evidence is used for hackathon demos and tests.
