from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=255)
    role: Literal["investigator", "reviewer", "viewer"] = "investigator"


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class CaseCreate(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    description: str = ""


class CaseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=255)
    description: str | None = None
    status: Literal["active", "review", "closed"] | None = None


class CaseOut(BaseModel):
    id: str
    code: str
    title: str
    description: str
    status: str
    created_by: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AssignmentCreate(BaseModel):
    user_id: str
    access_level: Literal["read", "write"] = "write"


class EvidenceOut(BaseModel):
    id: str
    case_id: str
    filename: str
    media_type: str
    mime_type: str
    file_size_bytes: int
    sha256_hash: str
    status: str
    extracted_summary: str
    created_at: datetime

    model_config = {"from_attributes": True}


class EventCreate(BaseModel):
    event_time: str = Field(min_length=1, max_length=128)
    title: str = Field(min_length=1, max_length=255)
    details: str = ""
    source_ref: str = ""


class ChallengeReviewRequest(BaseModel):
    decision: Literal["Accept", "Edit", "Reject", "Unknown"]
    edited_summary: str = ""
    note: str = ""


class QueryRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)


class CitationOut(BaseModel):
    id: str
    kind: str
    evidence_id: str = ""
    label: str
    location: str
    excerpt: str


class QueryResponse(BaseModel):
    answer: str
    answer_state: str
    context_outdated: bool
    citations: list[CitationOut]
    validated_references: list[str]
    rejected_references: list[str]
    session_id: str


class CameraCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    location: str = ""
    rtsp_url: str = ""
    clock_offset_seconds: int | None = None


class EclRunRequest(BaseModel):
    hypothesis: str = Field(min_length=4, max_length=2000)
