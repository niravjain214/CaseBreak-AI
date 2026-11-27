# API Documentation — CASEBREAK AI

## 1. Conventions
- **Base URL:** `/api/v1`
- **Authentication:** Bearer JWT (`HS256`) via `Authorization: Bearer <token>`.
- **Structured Error Format:**
```json
{
  "error": {
    "code": "HTTP_403",
    "message": "You do not have access to this case",
    "details": null
  }
}
```

## 2. Health & Auth
- `GET /api/v1/health` — Returns service and SQLite connectivity status.
- `POST /api/v1/auth/register` — Register a user (`investigator`, `reviewer`, or `viewer`).
- `POST /api/v1/auth/login` — Authenticate and receive `{ access_token, token_type, user }`.
- `GET /api/v1/auth/me` — Return the authenticated user profile (never exposes `password_hash`).

## 3. Cases & Access Control
- `GET /api/v1/cases` — List cases the user owns or is assigned to (`admin` sees all).
- `POST /api/v1/cases` — Create a case (requires `admin` or `investigator`).
- `GET /api/v1/cases/{case_id}` — Get case details (requires case access).
- `PATCH /api/v1/cases/{case_id}` — Update case title/description/status (requires `write` access).
- `DELETE /api/v1/cases/{case_id}` — Delete case (requires `admin` or `investigator` with `write` access).
- `POST /api/v1/cases/{case_id}/assignments` — Assign a user (`read` or `write`) to a case.
- `GET /api/v1/cases/{case_id}/audit-logs` — List case audit trail entries.

## 4. Evidence & Cameras
- `GET /api/v1/cases/{case_id}/evidence` — List case evidence items.
- `POST /api/v1/cases/{case_id}/evidence` — Upload multipart file; preserves untouched original under `uploads/originals/{case_id}/`, computes `sha256_hash`, and writes derivative JSON under `uploads/derivatives/{case_id}/`.
- `DELETE /api/v1/cases/{case_id}/evidence/{evidence_id}` — Delete evidence record.
- `GET /api/v1/cases/{case_id}/cameras` & `POST /api/v1/cases/{case_id}/cameras` — Manage case cameras.

## 5. Video Intelligence & Streams
- `POST /api/v1/cases/{case_id}/video/upload` — Upload MP4 (`202 Accepted`), preserve original under `uploads/originals/{case_id}/`, compute SHA-256, and process frames/tracks/zones in background worker.
- `POST /api/v1/cases/{case_id}/video/streams` — Start authorized RTSP stream ingestion (`rtsp://` / `rtsps://`, `202 Accepted`).
- `GET /api/v1/cases/{case_id}/video/streams` — Live stream statuses.
- `GET /api/v1/cases/{case_id}/video/jobs` — Background worker processing states, retries, and latency metrics.
- `GET /api/v1/cases/{case_id}/video/zones` & `POST /api/v1/cases/{case_id}/video/zones` — Configurable normalized `[x1, y1, x2, y2]` detection zones.
- `GET /api/v1/cases/{case_id}/video/summary` — Clean video observations and timestamps for UI display.
- `POST /api/v1/cases/{case_id}/video/{evidence_id}/redact` — Start configurable privacy face-blurring job (`blur_strength`: 5–99) preserving original evidence.
- `GET /api/v1/cases/{case_id}/video/{evidence_id}/redactions` — List redaction jobs, metadata, and review status.
- `POST /api/v1/cases/{case_id}/video/redactions/{job_id}/review` — Human review (`approved | rejected`) of redacted footage.
- `GET /api/v1/cases/{case_id}/video/{evidence_id}/annotations` & `POST /api/v1/cases/{case_id}/video/{evidence_id}/annotations` — Human identity annotations (`Unverified | Verified | Disputed`) with independent source reference.
- `PATCH /api/v1/cases/{case_id}/video/annotations/{annotation_id}` — Update verification status and notes.

## 6. Timeline, Intelligence, ECL & AI Assistant
- `GET /api/v1/cases/{case_id}/timeline` & `POST /api/v1/cases/{case_id}/timeline` — List or add timeline events.
- `GET /api/v1/cases/{case_id}/intelligence` — Retrieve extracted `entities`, `claims`, and `track_observations`.
- `GET /api/v1/cases/{case_id}/ecl` — Retrieve `challenges`, `conflicts`, `evidence_gaps`, and `hypotheses`.
- `POST /api/v1/cases/{case_id}/ecl/run` — Run versioned Unified Evidence Intelligence & ECL against an investigator hypothesis (returns supporting evidence, potential conflicts, unknown information, alternative explanations, and recommended next checks with validated IDs/sources).
- `GET /api/v1/cases/{case_id}/ecl/history` — List versioned ECL analysis runs.
- `POST /api/v1/cases/{case_id}/ecl/challenges/{challenge_id}/review` — Record separate human review (`Accept | Edit | Reject | Unknown`, `edited_summary`, `note`) while keeping original AI findings immutable.
- `GET /api/v1/cases/{case_id}/reports/summary` — Structured JSON report data.
- `GET /api/v1/cases/{case_id}/reports/pdf` — Download ReportLab PDF investigation brief.
- `GET /api/v1/cases/{case_id}/assistant/status` — Check whether the Investigation Assistant is unlocked (requires at least one completed analysis run) and whether `context_outdated` is true.
- `POST /api/v1/cases/{case_id}/query` — Locked (`409`) until initial analysis completes; returns `{ answer, answer_state, context_outdated, citations, validated_references, rejected_references, session_id }` strictly scoped to `case_id`.
