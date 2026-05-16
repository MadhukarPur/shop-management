from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.database import get_db

bearer_scheme = HTTPBearer()


async def get_current_staff(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
):
    from app.models.staff import Staff

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={"status": "error", "code": "unauthorized", "message": "Invalid or expired token"},
    )
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
        staff_id: int = payload.get("sub")
        if staff_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    result = await db.execute(select(Staff).where(Staff.id == int(staff_id)))
    staff = result.scalar_one_or_none()
    if staff is None or not staff.is_active:
        raise credentials_exception
    return staff


def require_roles(*roles):
    async def checker(current_staff=Depends(get_current_staff)):
        if current_staff.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "status": "error",
                    "code": "forbidden",
                    "message": f"Role {current_staff.role} is not permitted for this action",
                },
            )
        return current_staff
    return checker
