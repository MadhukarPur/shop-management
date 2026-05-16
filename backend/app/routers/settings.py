from typing import Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.settings import Setting
from app.models.staff import StaffRole
from app.dependencies import get_current_staff, require_roles

router = APIRouter(prefix="/settings", tags=["settings"])

PUBLIC_KEYS = {
    "shop_name", "shop_address", "shop_phone", "shop_gstin",
    "currency_symbol", "shop_cin", "shop_email", "shop_state",
}


@router.get("/public")
async def get_public_settings(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Setting).where(Setting.key.in_(PUBLIC_KEYS)))
    settings = result.scalars().all()
    return {s.key: s.value for s in settings}


@router.get("/")
async def get_all_settings(
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN)),
):
    result = await db.execute(select(Setting))
    settings = result.scalars().all()
    return {s.key: s.value for s in settings}


# /bulk must be registered BEFORE /{key} so FastAPI doesn't match "bulk" as a key
@router.put("/bulk")
async def bulk_upsert_settings(
    body: Dict[str, str],
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN)),
):
    for key, value in body.items():
        result = await db.execute(select(Setting).where(Setting.key == key))
        setting = result.scalar_one_or_none()
        if setting:
            setting.value = value
        else:
            db.add(Setting(key=key, value=value))
    await db.commit()
    return {"updated": list(body.keys())}


@router.put("/{key}")
async def upsert_setting(
    key: str,
    body: Dict[str, Any],
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN)),
):
    value = str(body.get("value", ""))
    result = await db.execute(select(Setting).where(Setting.key == key))
    setting = result.scalar_one_or_none()
    if setting:
        setting.value = value
    else:
        setting = Setting(key=key, value=value)
        db.add(setting)
    await db.commit()
    return {"key": key, "value": value}
