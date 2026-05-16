import os
import uuid
from typing import Optional, List
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.inventory import Item, ItemVariant, Stock, StockAdjustment, ItemCategory
from app.models.staff import Staff, StaffRole
from app.schemas.inventory import (
    ItemCreate, ItemUpdate, ItemOut, ItemSearchOut,
    VariantCreate, VariantOut,
    StockAdjustmentCreate, StockAdjustmentOut,
)
from app.dependencies import get_current_staff, require_roles
from app.config import settings

router = APIRouter(prefix="/inventory", tags=["inventory"])


async def _load_item(db: AsyncSession, item_id: int, with_relations: bool = False) -> Item:
    q = select(Item).where(Item.id == item_id)
    if with_relations:
        q = q.options(*_item_load_opts())
    result = await db.execute(q)
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


def _item_load_opts():
    return [
        selectinload(Item.stock),
        selectinload(Item.variants).selectinload(ItemVariant.stock),
    ]


@router.get("/items/search", response_model=List[ItemSearchOut])
async def search_items(
    q: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(
        select(Item)
        .options(*_item_load_opts())
        .where(
            Item.is_active == True,
            (Item.name.ilike(f"%{q}%")) | (Item.sku.ilike(f"%{q}%")) | (Item.barcode == q),
        )
        .limit(20)
    )
    return result.scalars().all()


@router.get("/items/low-stock", response_model=List[ItemOut])
async def low_stock_items(
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(
        select(Item).options(*_item_load_opts()).where(Item.is_active == True)
    )
    items = result.scalars().all()
    return [
        item for item in items
        if item.stock and item.stock.qty_on_hand <= item.reorder_level
    ]


@router.get("/items/", response_model=List[ItemOut])
async def list_items(
    category: Optional[ItemCategory] = None,
    search: Optional[str] = None,
    has_variants: Optional[bool] = None,
    low_stock: bool = False,
    is_active: Optional[bool] = True,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    q = select(Item)
    if category:
        q = q.where(Item.category == category)
    if search:
        q = q.where(Item.name.ilike(f"%{search}%") | Item.sku.ilike(f"%{search}%"))
    if has_variants is not None:
        q = q.where(Item.has_variants == has_variants)
    if is_active is not None:
        q = q.where(Item.is_active == is_active)
    q = q.offset(skip).limit(limit).order_by(Item.created_at.desc())
    q = q.options(*_item_load_opts())
    result = await db.execute(q)
    items = result.scalars().all()
    if low_stock:
        return [i for i in items if i.stock and i.stock.qty_on_hand <= i.reorder_level]
    return items


@router.post("/items/", response_model=ItemOut, status_code=201)
async def create_item(
    data: ItemCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.STOREKEEPER)),
):
    existing = await db.execute(select(Item).where(Item.sku == data.sku))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="SKU already exists")
    item = Item(**data.model_dump())
    db.add(item)
    await db.flush()
    stock = Stock(item_id=item.id, qty_on_hand=Decimal("0"))
    db.add(stock)
    await db.commit()
    await db.refresh(item)
    item.stock = stock
    item.variants = []
    return item


@router.get("/items/{item_id}", response_model=ItemOut)
async def get_item(item_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    return await _load_item(db, item_id, with_relations=True)


@router.put("/items/{item_id}", response_model=ItemOut)
async def update_item(
    item_id: int,
    data: ItemUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.STOREKEEPER)),
):
    item = await _load_item(db, item_id)
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(item, field, value)
    await db.commit()
    await db.refresh(item)
    stock_r = await db.execute(select(Stock).where(Stock.item_id == item.id))
    item.stock = stock_r.scalar_one_or_none()
    item.variants = []
    return item


@router.delete("/items/{item_id}", status_code=204)
async def delete_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    item = await _load_item(db, item_id)
    item.is_active = False
    await db.commit()


@router.post("/items/{item_id}/image")
async def upload_image(
    item_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.STOREKEEPER)),
):
    import aiofiles
    item = await _load_item(db, item_id)
    ext = os.path.splitext(file.filename or "image.jpg")[1] or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    path = os.path.join(settings.MEDIA_DIR, "items", filename)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    async with aiofiles.open(path, "wb") as f:
        content = await file.read()
        await f.write(content)
    item.image_url = f"/media/items/{filename}"
    await db.commit()
    return {"image_url": item.image_url}


@router.post("/items/{item_id}/variants", response_model=VariantOut, status_code=201)
async def add_variant(
    item_id: int,
    data: VariantCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.STOREKEEPER)),
):
    item = await _load_item(db, item_id)
    variant = ItemVariant(item_id=item_id, **data.model_dump())
    db.add(variant)
    await db.flush()
    stock = Stock(variant_id=variant.id, qty_on_hand=Decimal("0"))
    db.add(stock)
    await db.commit()
    await db.refresh(variant)
    variant.stock = stock
    return variant


@router.put("/items/{item_id}/variants/{vid}", response_model=VariantOut)
async def update_variant(
    item_id: int,
    vid: int,
    data: VariantCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.STOREKEEPER)),
):
    result = await db.execute(select(ItemVariant).where(ItemVariant.id == vid, ItemVariant.item_id == item_id))
    variant = result.scalar_one_or_none()
    if not variant:
        raise HTTPException(status_code=404, detail="Variant not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(variant, field, value)
    await db.commit()
    await db.refresh(variant)
    return variant


# Stock adjustments
@router.post("/stock/adjust", response_model=StockAdjustmentOut, status_code=201)
async def adjust_stock(
    data: StockAdjustmentCreate,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.STOREKEEPER)),
):
    stock_r = await db.execute(select(Stock).where(Stock.item_id == data.item_id))
    stock = stock_r.scalar_one_or_none()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock record not found")
    if abs(float(stock.qty_on_hand) - float(data.qty_before)) > 0.001:
        raise HTTPException(status_code=409, detail=f"Stock qty mismatch. Current: {stock.qty_on_hand}")
    qty_after = data.qty_before + data.qty_delta
    if qty_after < 0:
        raise HTTPException(status_code=400, detail="Stock cannot go negative")
    adj = StockAdjustment(
        item_id=data.item_id,
        staff_id=current_staff.id,
        qty_before=data.qty_before,
        qty_delta=data.qty_delta,
        qty_after=qty_after,
        reason=data.reason,
        notes=data.notes,
    )
    db.add(adj)
    stock.qty_on_hand = qty_after
    await db.commit()
    await db.refresh(adj)
    return adj


@router.get("/stock/adjustments", response_model=List[StockAdjustmentOut])
async def list_adjustments(
    item_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    q = select(StockAdjustment)
    if item_id:
        q = q.where(StockAdjustment.item_id == item_id)
    q = q.order_by(StockAdjustment.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()
