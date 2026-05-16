from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.staff import Staff, StaffRole, ShiftSession
from app.schemas.staff import (
    StaffCreate, StaffUpdate, StaffOut, ResetPINRequest,
    OpenShiftRequest, CloseShiftRequest, ShiftSessionOut
)
from app.services.auth_service import get_password_hash, get_pin_hash
from app.dependencies import get_current_staff, require_roles

router = APIRouter(prefix="/staff", tags=["staff"])


@router.get("/", response_model=List[StaffOut])
async def list_staff(
    role: Optional[StaffRole] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN)),
):
    q = select(Staff)
    if role:
        q = q.where(Staff.role == role)
    if is_active is not None:
        q = q.where(Staff.is_active == is_active)
    if search:
        q = q.where(
            (Staff.username.ilike(f"%{search}%")) |
            (Staff.first_name.ilike(f"%{search}%")) |
            (Staff.last_name.ilike(f"%{search}%"))
        )
    result = await db.execute(q.order_by(Staff.created_at.desc()))
    return result.scalars().all()


@router.post("/", response_model=StaffOut, status_code=201)
async def create_staff(
    data: StaffCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN)),
):
    existing = await db.execute(select(Staff).where(Staff.username == data.username))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Username already exists")
    staff = Staff(
        username=data.username,
        email=data.email,
        first_name=data.first_name,
        last_name=data.last_name,
        role=data.role,
        pin_hash=get_pin_hash(data.pin),
        password_hash=get_password_hash(data.password) if data.password else None,
    )
    db.add(staff)
    await db.commit()
    await db.refresh(staff)
    return staff


@router.get("/{staff_id}", response_model=StaffOut)
async def get_staff(
    staff_id: int,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(get_current_staff),
):
    if current_staff.role != StaffRole.ADMIN and current_staff.id != staff_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    result = await db.execute(select(Staff).where(Staff.id == staff_id))
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    return staff


@router.put("/{staff_id}", response_model=StaffOut)
async def update_staff(
    staff_id: int,
    data: StaffUpdate,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(get_current_staff),
):
    if current_staff.role != StaffRole.ADMIN and current_staff.id != staff_id:
        raise HTTPException(status_code=403, detail="Forbidden")
    result = await db.execute(select(Staff).where(Staff.id == staff_id))
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    for field, value in data.model_dump(exclude_none=True).items():
        if field == "role" and current_staff.role != StaffRole.ADMIN:
            continue
        setattr(staff, field, value)
    await db.commit()
    await db.refresh(staff)
    return staff


@router.delete("/{staff_id}", status_code=204)
async def delete_staff(
    staff_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN)),
):
    result = await db.execute(select(Staff).where(Staff.id == staff_id))
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    staff.is_active = False
    await db.commit()


@router.post("/{staff_id}/reset-pin", status_code=200)
async def reset_pin(
    staff_id: int,
    data: ResetPINRequest,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN)),
):
    result = await db.execute(select(Staff).where(Staff.id == staff_id))
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    staff.pin_hash = get_pin_hash(data.pin)
    await db.commit()
    return {"status": "ok"}


# Sessions
sessions_router = APIRouter(prefix="/sessions", tags=["sessions"])


@sessions_router.post("/open", response_model=ShiftSessionOut, status_code=201)
async def open_shift(
    data: OpenShiftRequest,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(get_current_staff),
):
    existing = await db.execute(
        select(ShiftSession).where(
            ShiftSession.staff_id == current_staff.id,
            ShiftSession.logout_at == None,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Shift already open")
    session = ShiftSession(staff_id=current_staff.id, opening_cash=data.opening_cash)
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@sessions_router.post("/close", response_model=ShiftSessionOut)
async def close_shift(
    data: CloseShiftRequest,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(get_current_staff),
):
    from datetime import datetime, timezone
    result = await db.execute(
        select(ShiftSession).where(
            ShiftSession.staff_id == current_staff.id,
            ShiftSession.logout_at == None,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=400, detail="No open shift found")
    session.logout_at = datetime.now(timezone.utc)
    session.closing_cash = data.closing_cash
    await db.commit()
    await db.refresh(session)
    return session


@sessions_router.get("/current", response_model=Optional[ShiftSessionOut])
async def current_session(
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(get_current_staff),
):
    result = await db.execute(
        select(ShiftSession).where(
            ShiftSession.staff_id == current_staff.id,
            ShiftSession.logout_at == None,
        )
    )
    return result.scalar_one_or_none()


@sessions_router.get("/", response_model=List[ShiftSessionOut])
async def list_sessions(
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    result = await db.execute(
        select(ShiftSession).order_by(ShiftSession.login_at.desc()).offset(skip).limit(limit)
    )
    return result.scalars().all()
