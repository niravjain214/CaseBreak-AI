import os
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.entities import User, UserSession
from app.schemas.api import LoginRequest, RegisterRequest, TokenOut, UserOut
from app.services.seed import record_audit

router = APIRouter(prefix="/auth", tags=["auth"])


class GoogleAuthRequest(BaseModel):
    credential: str = Field(min_length=10)


def _issue_single_session_token(db: Session, user: User) -> str:
    """Enforce one active session per user by rotating their session_id."""
    sid = secrets.token_hex(16)
    session_row = db.query(UserSession).filter(UserSession.user_id == user.id).first()
    if session_row is None:
        db.add(UserSession(user_id=user.id, session_id=sid))
    else:
        session_row.session_id = sid
    return create_access_token(user.id, user.role, session_id=sid)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=payload.role,
    )
    db.add(user)
    db.flush()
    token = _issue_single_session_token(db, user)
    record_audit(db, action="user_registered", actor_id=user.id, target_type="user", target_id=user.id)
    db.commit()
    db.refresh(user)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email, User.is_active.is_(True)).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = _issue_single_session_token(db, user)
    record_audit(db, action="user_login", actor_id=user.id, target_type="user", target_id=user.id)
    db.commit()
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.post("/google", response_model=TokenOut)
def google_login(payload: GoogleAuthRequest, db: Session = Depends(get_db)):
    client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip() or None
    try:
        info = google_id_token.verify_oauth2_token(
            payload.credential, google_requests.Request(), client_id
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Google credential",
        ) from exc

    email = (info.get("email") or "").strip().lower()
    if not email or not info.get("email_verified"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google account email is not verified",
        )

    user = db.query(User).filter(User.email == email).first()
    if user is None:
        user = User(
            email=email,
            password_hash=hash_password(secrets.token_urlsafe(32)),
            full_name=(info.get("name") or email.split("@")[0]).strip(),
            role="investigator",
        )
        db.add(user)
        db.flush()
    elif not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is disabled")

    token = _issue_single_session_token(db, user)
    record_audit(db, action="user_google_login", actor_id=user.id, target_type="user", target_id=user.id)
    db.commit()
    db.refresh(user)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.get("/config")
def auth_config():
    return {"google_client_id": os.getenv("GOOGLE_CLIENT_ID", "").strip()}
