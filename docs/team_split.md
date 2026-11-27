# Team Work Split — CASEBREAK AI (HIMOVATION 2026)

The repository is structured as a modular monolith so three engineers can work in parallel on separate branches without merge conflicts.

| Member | Branch | Scope & Owned Paths |
| --- | --- | --- |
| **Nirav** | `niravs-work` | **Core Backend, Auth, Evidence Integrity & PDF Reporting:** `backend/app/core/`, `backend/app/models/`, `backend/app/schemas/`, `backend/app/api/auth.py`, `cases.py`, `evidence.py`, `backend/app/services/evidence_service.py`, `report_service.py`, `seed.py`, `tests/test_backend_api.py`, `tests/test_e2e_workflow.py` |
| **Tanay** | `tanays-work` | **Video Intelligence, Privacy Redaction, ECL & Gemini AI:** `backend/app/api/video.py`, `face_intelligence.py`, `investigation.py`, `backend/app/services/video_service.py`, `face_redaction_service.py`, `temporal_engine.py`, `ecl_engine.py`, `assistant_service.py`, `tests/test_video_intelligence.py`, `test_face_intelligence.py`, `test_ecl_engine.py`, `test_assistant.py` |
| **Swati** | `swatis-work` | **Frontend UI/UX, Case Workspace & Demo Fixtures:** `frontend/src/`, `frontend/tailwind.config.js`, `frontend/index.html`, `sample_data/` |
