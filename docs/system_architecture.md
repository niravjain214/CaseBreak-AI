# System Architecture — CASEBREAK AI

## 1. Overview
**CASEBREAK AI** (*The Investigation Challenger*, HIMOVATION 2026 Solve-a-Thon) is a **modular monolithic** web application for analyzing fictional investigative cases across documents, tabular logs, and video evidence.

## 2. High-Level Topology

```mermaid
flowchart TB
    UI["Frontend (React + TS + Vite + Tailwind + shadcn/ui)"]
    API["FastAPI Modular Monolith (backend/)"]
    DB[("SQLite (casebreak.db)")]
    FS[("Local Storage (uploads/)")]
    Gemini["Google Gemini API"]
    DocPipe["Document Pipeline (PyMuPDF, python-docx, Pandas, Tesseract)"]
    VidPipe["Video Pipeline (MediaMTX, FFmpeg, OpenCV, YOLO, ByteTrack)"]

    UI -->|REST JSON + Multipart| API
    API -->|SQLAlchemy ORM| DB
    API -->|Save / Read Evidence| FS
    API --> DocPipe
    API --> VidPipe
    API -->|Prompts & Context| Gemini
    DocPipe -->|Extracted Text & Tables| DB
    VidPipe -->|Detections, Tracks & Keyframes| DB
```

## 3. Modular Monolith Boundaries (`backend/app/`)
- `core/`: App configuration (`pydantic-settings`), SQLite engine/session (`SQLAlchemy`).
- `models/`: SQLAlchemy ORM tables (`Case`, `EvidenceItem`, `TimelineEvent`, `Finding`).
- `schemas/`: Pydantic request/response contracts.
- `api/`: Versioned FastAPI routers (`/api/v1/health`, `/cases`, `/evidence`, `/query`).
- `services/`: Cohesive domain modules (`documents`, `video`, `gemini_ai`) invoked in-process (using FastAPI `BackgroundTasks` for long-running parsing/video jobs).

## 4. Core Workflow
1. **Case Creation:** Investigator creates a case in the UI.
2. **Evidence Ingestion:** Fictional documents (PDF, DOCX, CSV/XLSX, images) or video files/RTSP streams (via MediaMTX) are stored in `uploads/{case_id}/`.
3. **Processing:**
   - Documents are parsed with PyMuPDF / python-docx / Pandas, with Tesseract OCR fallback for scanned pages/images.
   - Video is decoded via FFmpeg/OpenCV and analyzed with YOLO + ByteTrack for object/person tracking and keyframe extraction.
4. **AI Synthesis:** Google Gemini analyzes extracted text, tabular records, and video detections to build timelines, detect contradictions, and answer investigator queries with source citations.
