from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.staff import Staff
from app.schemas.staff import PINLoginRequest, TokenResponse, TokenLoginRequest, StaffOut
from app.services.auth_service import verify_pin, verify_password, create_access_token
from app.dependencies import get_current_staff

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/pin-login", response_model=TokenResponse)
async def pin_login(request: Request, data: PINLoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Staff).where(Staff.username == data.username))
    staff = result.scalar_one_or_none()
    if not staff or not verify_pin(data.pin, staff.pin_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"status": "error", "code": "invalid_credentials", "message": "Invalid username or PIN"},
        )
    if not staff.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"status": "error", "code": "account_disabled", "message": "Account is disabled"},
        )
    staff.last_login = datetime.now(timezone.utc)
    await db.commit()
    token = create_access_token({"sub": str(staff.id)})
    return TokenResponse(access_token=token, staff=StaffOut.model_validate(staff))


@router.post("/token", response_model=TokenResponse)
async def token_login(data: TokenLoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Staff).where(Staff.username == data.username))
    staff = result.scalar_one_or_none()
    if not staff or not staff.password_hash or not verify_password(data.password, staff.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"status": "error", "code": "invalid_credentials", "message": "Invalid credentials"},
        )
    if not staff.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    staff.last_login = datetime.now(timezone.utc)
    await db.commit()
    token = create_access_token({"sub": str(staff.id)})
    return TokenResponse(access_token=token, staff=StaffOut.model_validate(staff))


@router.get("/me", response_model=StaffOut)
async def get_me(current_staff: Staff = Depends(get_current_staff)):
    return current_staff


@router.post("/logout")
async def logout(current_staff: Staff = Depends(get_current_staff)):
    return {"status": "ok", "message": "Logged out"}
