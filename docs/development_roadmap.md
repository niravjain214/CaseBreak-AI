# Development Roadmap — CASEBREAK AI (HIMOVATION 2026)

## Phase 1: Architecture & Skeleton (Current)
- [x] Directory structure (`frontend/`, `backend/`, `sample_data/`, `docs/`, `uploads/`, `tests/`).
- [x] Architecture, DB, AI, and API documentation.
- [x] Environment template (`.env.example`) and `.gitignore`.
- [x] Minimal FastAPI + SQLAlchemy + SQLite backend skeleton (`/api/v1/health`).
- [x] Minimal React + TypeScript + Vite + Tailwind + shadcn/ui-ready frontend skeleton.
- [x] Verify both backend and frontend start cleanly.

## Phase 2: Case & Document Ingestion
- [ ] SQLite models (`cases`, `evidence_items`, `evidence_chunks`).
- [ ] Case CRUD and evidence upload endpoints with safe path handling.
- [ ] Document parsers (PyMuPDF, python-docx, Pandas, Tesseract OCR).
- [ ] Fictional sample evidence in `sample_data/` and parser unit tests in `tests/`.

## Phase 3: Google Gemini Investigation Engine
- [ ] Grounded Q&A endpoint (`/cases/{id}/query`) using Gemini API.
- [ ] Timeline extraction and contradiction detection (`/timeline`, `/findings`).

## Phase 4: Video & Live Stream Pipeline
- [ ] FFmpeg + OpenCV + YOLO + ByteTrack pipeline for uploaded video and MediaMTX RTSP streams.
- [ ] Store `video_tracks` in SQLite and surface in Gemini queries and UI.

## Phase 5: Demo Polish
- [ ] Complete shadcn/ui investigation workspace (Case Dashboard, Evidence Viewer, Timeline, AI Chat).
- [ ] End-to-end demo rehearsal with fictional evidence only.
