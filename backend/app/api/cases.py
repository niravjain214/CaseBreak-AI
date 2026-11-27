import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_case_access, require_roles
from app.models.entities import AuditLog, Case, CaseAssignment, User
from app.schemas.api import AssignmentCreate, CaseCreate, CaseOut, CaseUpdate
from app.services.seed import record_audit

router = APIRouter(prefix="/cases", tags=["cases"])


@router.get("", response_model=list[CaseOut])
def list_cases(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "admin":
        return db.query(Case).order_by(Case.created_at.desc()).all()
    assigned_ids = [
        r.case_id
        for r in db.query(CaseAssignment.case_id).filter(CaseAssignment.user_id == user.id).all()
    ]
    return (
        db.query(Case)
        .filter((Case.created_by == user.id) | (Case.id.in_(assigned_ids)))
        .order_by(Case.created_at.desc())
        .all()
    )


@router.post("", response_model=CaseOut, status_code=status.HTTP_201_CREATED)
def create_case(
    payload: CaseCreate,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    code = f"CB-2026-{uuid.uuid4().hex[:4].upper()}"
    case = Case(
        code=code,
        title=payload.title,
        description=payload.description,
        created_by=user.id,
    )
    db.add(case)
    db.flush()
    db.add(CaseAssignment(case_id=case.id, user_id=user.id, access_level="write"))
    record_audit(db, action="case_created", actor_id=user.id, case_id=case.id, target_type="case", target_id=case.id)
    db.commit()
    db.refresh(case)
    return case


@router.get("/{case_id}", response_model=CaseOut)
def get_case(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return require_case_access(case_id, user, db)


@router.patch("/{case_id}", response_model=CaseOut)
def update_case(
    case_id: str,
    payload: CaseUpdate,
    user: User = Depends(require_roles("admin", "investigator", "reviewer")),
    db: Session = Depends(get_db),
):
    case = require_case_access(case_id, user, db, write=True)
    if payload.title is not None:
        case.title = payload.title
    if payload.description is not None:
        case.description = payload.description
    if payload.status is not None:
        case.status = payload.status
    record_audit(db, action="case_updated", actor_id=user.id, case_id=case.id, target_type="case", target_id=case.id)
    db.commit()
    db.refresh(case)
    return case


@router.delete("/{case_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_case(
    case_id: str,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    case = require_case_access(case_id, user, db, write=True)
    record_audit(db, action="case_deleted", actor_id=user.id, case_id=case.id, target_type="case", target_id=case.id)
    db.delete(case)
    db.commit()


@router.post("/{case_id}/assignments", status_code=status.HTTP_201_CREATED)
def assign_user(
    case_id: str,
    payload: AssignmentCreate,
    user: User = Depends(require_roles("admin", "investigator")),
    db: Session = Depends(get_db),
):
    require_case_access(case_id, user, db, write=True)
    if not db.query(User).filter(User.id == payload.user_id).first():
        raise HTTPException(status_code=404, detail="Target user not found")
    existing = (
        db.query(CaseAssignment)
        .filter(CaseAssignment.case_id == case_id, CaseAssignment.user_id == payload.user_id)
        .first()
    )
    if existing:
        existing.access_level = payload.access_level
    else:
        db.add(CaseAssignment(case_id=case_id, user_id=payload.user_id, access_level=payload.access_level))
    record_audit(
        db,
        action="case_assigned",
        actor_id=user.id,
        case_id=case_id,
        target_type="user",
        target_id=payload.user_id,
    )
    db.commit()
    return {"case_id": case_id, "user_id": payload.user_id, "access_level": payload.access_level}


@router.get("/{case_id}/audit-logs")
def list_audit_logs(case_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    require_case_access(case_id, user, db)
    rows = (
        db.query(AuditLog)
        .filter(AuditLog.case_id == case_id)
        .order_by(AuditLog.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "action": r.action,
            "actor_id": r.actor_id,
            "target_type": r.target_type,
            "target_id": r.target_id,
            "details": r.details,
            "created_at": r.created_at,
        }
        for r in rows
    ]
