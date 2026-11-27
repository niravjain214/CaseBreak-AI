# CASEBREAK AI — The Investigation Challenger

Built for **HIMOVATION 2026 Solve-a-Thon**.

A modular monolithic AI investigation platform for analyzing fictional case documents, tabular logs, and video evidence with grounded Gemini Q&A, Evidence Challenge Loop (ECL), privacy face redaction, and ReportLab PDF briefs.

## Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic, ReportLab
- **Database:** SQLite (`casebreak.db`)
- **AI & Media:** Google Gemini API, PyMuPDF, python-docx, Pandas, Tesseract OCR, MediaMTX, FFmpeg, OpenCV, YOLO, ByteTrack

## Setup Instructions
1. **Environment:**
   ```bash
   cp .env.example .env
   ```
   Set `SECRET_KEY` and (optionally) `GEMINI_API_KEY` in `.env`. Never commit `.env`.

2. **Backend (FastAPI):**
   ```bash
   cd backend
   python -m venv .venv
   # Windows: .venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
   Synthetic demo account seeded on startup: `demo@casebreak.local` / `DemoCasebreak2026!` (override via `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD`).

3. **Frontend (Vite + React):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

4. **Run Tests:**
   ```bash
   backend\.venv\Scripts\pytest tests/ -v
   npm --prefix frontend run build
   ```

## Final Hackathon Demo Checklist
- [ ] Start FastAPI (`uvicorn app.main:app --port 8000`) and Vite (`npm run dev`).
- [ ] Click **Sign in (Demo)** in the top bar and confirm badge shows `FastAPI Connected`.
- [ ] Open fictional case `CB-2026-041` (*Meridian Port Customs Discrepancy*).
- [ ] Upload a fictional document or MP4 in **Evidence** (original preserved in `uploads/originals/`, derivative in `uploads/derivatives/`).
- [ ] Inspect **Video Evidence Summary** -> toggle **Privacy & Review** -> run face blur redaction or add a human identity annotation (`Unverified` / `Verified` / `Disputed`).
- [ ] Open **ECL** -> enter a hypothesis -> click **Run Evidence Challenge** -> test **Accept / Edit / Reject / Unknown** human review controls.
- [ ] Open **AI Assistant** -> ask a case question -> expand clickable citations.
- [ ] Open **Reports** -> click **Download PDF** to export the ReportLab investigation brief.
- [ ] *(Optional for live RTSP/YOLO demo)*: Ensure `ffmpeg`, `opencv-python-headless`, `ultralytics`, and a local MediaMTX RTSP server are installed and running.
