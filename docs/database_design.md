# Database Design — CASEBREAK AI

## 1. Overview
CASEBREAK AI uses **SQLite** via **SQLAlchemy** (`backend/app/models/entities.py`). All domain tables are scoped by `case_id` and enforced via case-level access control.

## 2. Implemented Tables (23 Models)

### Core & Access Control
1. `users`: `id`, `email`, `password_hash` (`scrypt`), `full_name`, `role` (`admin | investigator | reviewer | viewer`), `is_active`, `created_at`
2. `cases`: `id`, `code`, `title`, `description`, `status`, `created_by`, `created_at`
3. `case_assignments`: `id`, `case_id`, `user_id`, `access_level` (`read | write`), `assigned_at`
4. `audit_logs`: `id`, `case_id`, `actor_id`, `action`, `target_type`, `target_id`, `details`, `created_at`

### Evidence & Document Intelligence
5. `evidence`: `id`, `case_id`, `uploaded_by`, `filename`, `media_type`, `mime_type`, `file_size_bytes`, `sha256_hash`, `original_path`, `derivative_path`, `status`, `extracted_summary`, `created_at`
6. `document_pages`: `id`, `case_id`, `evidence_id`, `page_number`, `text_content`, `ocr_used`
7. `claims`: `id`, `case_id`, `evidence_id`, `statement`, `source_ref`, `confidence`
8. `entities`: `id`, `case_id`, `evidence_id`, `name`, `category`, `mentions`
9. `events`: `id`, `case_id`, `evidence_id`, `event_time`, `title`, `details`, `source_ref`, `verified`

### Video & Media Pipeline
10. `cameras`: `id`, `case_id`, `name`, `location`, `rtsp_url`
11. `video_streams`: `id`, `case_id`, `camera_id`, `status`, `started_at`
12. `video_segments`: `id`, `case_id`, `evidence_id`, `stream_id`, `start_sec`, `end_sec`, `summary`
13. `detection_events`: `id`, `case_id`, `segment_id`, `label`, `confidence`, `timestamp_sec`
14. `track_observations`: `id`, `case_id`, `evidence_id`, `track_id`, `label`, `time_range`, `confidence`, `summary`
15. `video_annotations`: `id`, `case_id`, `evidence_id`, `author_id`, `timestamp_sec`, `note`
16. `redaction_jobs`: `id`, `case_id`, `evidence_id`, `target_type`, `status`, `output_path`

### Evidence Challenge Loop (ECL) & AI
17. `conflicts`: `id`, `case_id`, `title`, `description`, `severity`, `evidence_refs_json`
18. `evidence_gaps`: `id`, `case_id`, `title`, `description`, `status`
19. `hypotheses`: `id`, `case_id`, `statement`, `confidence`, `status`
20. `challenge_results`: `id`, `case_id`, `kind`, `severity`, `title`, `description`, `evidence_refs_json`, `status`, `challenge_note`
21. `reviews`: `id`, `case_id`, `challenge_id`, `reviewer_id`, `decision`, `note`, `created_at`
22. `analysis_runs`: `id`, `case_id`, `run_type`, `status`, `started_at`
23. `assistant_sessions`: `id`, `case_id`, `user_id`, `question`, `answer`, `validated_refs_json`, `created_at`
