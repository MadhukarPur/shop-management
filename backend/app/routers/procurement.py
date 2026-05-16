from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.models.procurement import Supplier, PurchaseOrder, PurchaseOrderItem, POStatus
from app.models.inventory import Item, Stock
from app.models.staff import Staff, StaffRole
from app.schemas.procurement import (
    SupplierCreate, SupplierUpdate, SupplierOut,
    POCreate, POUpdate, POOut, POReceiveRequest,
)
from app.dependencies import get_current_staff, require_roles

router = APIRouter(prefix="/procurement", tags=["procurement"])


@router.get("/suppliers/", response_model=List[SupplierOut])
async def list_suppliers(
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    q = select(Supplier)
    if search:
        q = q.where(Supplier.name.ilike(f"%{search}%"))
    result = await db.execute(q.offset(skip).limit(limit).order_by(Supplier.name))
    return result.scalars().all()


@router.post("/suppliers/", response_model=SupplierOut, status_code=201)
async def create_supplier(
    data: SupplierCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    supplier = Supplier(**data.model_dump())
    db.add(supplier)
    await db.commit()
    await db.refresh(supplier)
    return supplier


@router.get("/suppliers/{supplier_id}", response_model=SupplierOut)
async def get_supplier(supplier_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    result = await db.execute(select(Supplier).where(Supplier.id == supplier_id))
    supplier = result.scalar_one_or_none()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    return supplier


@router.put("/suppliers/{supplier_id}", response_model=SupplierOut)
async def update_supplier(
    supplier_id: int,
    data: SupplierUpdate,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    result = await db.execute(select(Supplier).where(Supplier.id == supplier_id))
    supplier = result.scalar_one_or_none()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(supplier, field, value)
    await db.commit()
    await db.refresh(supplier)
    return supplier


async def _next_po_number(db: AsyncSession) -> str:
    year = datetime.now().year
    result = await db.execute(
        select(func.count(PurchaseOrder.id)).where(
            func.extract("year", PurchaseOrder.created_at) == year
        )
    )
    count = result.scalar() or 0
    return f"PO-{year}-{count + 1:04d}"


@router.get("/purchase-orders/", response_model=List[POOut])
async def list_pos(
    status: Optional[POStatus] = None,
    supplier_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    q = select(PurchaseOrder)
    if status:
        q = q.where(PurchaseOrder.status == status)
    if supplier_id:
        q = q.where(PurchaseOrder.supplier_id == supplier_id)
    result = await db.execute(q.order_by(PurchaseOrder.created_at.desc()).offset(skip).limit(limit))
    pos = result.scalars().all()
    out = []
    for po in pos:
        supplier_r = await db.execute(select(Supplier).where(Supplier.id == po.supplier_id))
        items_r = await db.execute(select(PurchaseOrderItem).where(PurchaseOrderItem.po_id == po.id))
        po.supplier = supplier_r.scalar_one_or_none()
        po.items = items_r.scalars().all()
        out.append(po)
    return out


@router.post("/purchase-orders/", response_model=POOut, status_code=201)
async def create_po(
    data: POCreate,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    po_number = await _next_po_number(db)
    total = sum(i.qty_ordered * i.cost_price for i in data.items)
    po = PurchaseOrder(
        po_number=po_number,
        supplier_id=data.supplier_id,
        staff_id=current_staff.id,
        notes=data.notes,
        expected_at=data.expected_at,
        total_amount=total,
    )
    db.add(po)
    await db.flush()
    for line in data.items:
        db.add(PurchaseOrderItem(po_id=po.id, **line.model_dump()))
    await db.commit()
    await db.refresh(po)
    supplier_r = await db.execute(select(Supplier).where(Supplier.id == po.supplier_id))
    items_r = await db.execute(select(PurchaseOrderItem).where(PurchaseOrderItem.po_id == po.id))
    po.supplier = supplier_r.scalar_one_or_none()
    po.items = items_r.scalars().all()
    return po


@router.get("/purchase-orders/{po_id}", response_model=POOut)
async def get_po(po_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po:
        raise HTTPException(status_code=404, detail="PO not found")
    supplier_r = await db.execute(select(Supplier).where(Supplier.id == po.supplier_id))
    items_r = await db.execute(select(PurchaseOrderItem).where(PurchaseOrderItem.po_id == po.id))
    po.supplier = supplier_r.scalar_one_or_none()
    po.items = items_r.scalars().all()
    return po


@router.post("/purchase-orders/{po_id}/send", response_model=POOut)
async def send_po(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po or po.status != POStatus.DRAFT:
        raise HTTPException(status_code=400, detail="PO must be in DRAFT status")
    po.status = POStatus.SENT
    po.ordered_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(po)
    supplier_r = await db.execute(select(Supplier).where(Supplier.id == po.supplier_id))
    items_r = await db.execute(select(PurchaseOrderItem).where(PurchaseOrderItem.po_id == po.id))
    po.supplier = supplier_r.scalar_one_or_none()
    po.items = items_r.scalars().all()
    return po


@router.post("/purchase-orders/{po_id}/receive", response_model=POOut)
async def receive_po(
    po_id: int,
    data: POReceiveRequest,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER, StaffRole.STOREKEEPER)),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po or po.status not in (POStatus.SENT, POStatus.DRAFT):
        raise HTTPException(status_code=400, detail="PO cannot be received in current status")

    receive_map = {r.item_id: r.qty_received for r in data.items}
    items_r = await db.execute(select(PurchaseOrderItem).where(PurchaseOrderItem.po_id == po_id))
    po_items = items_r.scalars().all()

    for po_item in po_items:
        qty = receive_map.get(po_item.item_id, po_item.qty_ordered)
        po_item.qty_received = qty
        stock_r = await db.execute(select(Stock).where(Stock.item_id == po_item.item_id))
        stock = stock_r.scalar_one_or_none()
        if stock:
            stock.qty_on_hand += qty

    po.status = POStatus.RECEIVED
    po.received_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(po)
    supplier_r = await db.execute(select(Supplier).where(Supplier.id == po.supplier_id))
    items_r2 = await db.execute(select(PurchaseOrderItem).where(PurchaseOrderItem.po_id == po.id))
    po.supplier = supplier_r.scalar_one_or_none()
    po.items = items_r2.scalars().all()
    return po


@router.post("/purchase-orders/{po_id}/cancel", response_model=POOut)
async def cancel_po(
    po_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    result = await db.execute(select(PurchaseOrder).where(PurchaseOrder.id == po_id))
    po = result.scalar_one_or_none()
    if not po or po.status == POStatus.RECEIVED:
        raise HTTPException(status_code=400, detail="Cannot cancel received PO")
    po.status = POStatus.CANCELLED
    await db.commit()
    await db.refresh(po)
    supplier_r = await db.execute(select(Supplier).where(Supplier.id == po.supplier_id))
    items_r = await db.execute(select(PurchaseOrderItem).where(PurchaseOrderItem.po_id == po.id))
    po.supplier = supplier_r.scalar_one_or_none()
    po.items = items_r.scalars().all()
    return po
