from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.customers import Customer, LoyaltyTransaction
from app.models.billing import Invoice, Udhaar
from app.models.staff import Staff, StaffRole
from app.schemas.customers import CustomerCreate, CustomerUpdate, CustomerOut, CustomerSearchOut, LoyaltyTransactionOut
from app.schemas.billing import UdhaarOut
from app.dependencies import get_current_staff, require_roles

router = APIRouter(prefix="/customers", tags=["customers"])


@router.get("/search", response_model=List[CustomerSearchOut])
async def search_customers(
    q: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(
        select(Customer).where(
            Customer.name.ilike(f"%{q}%") | Customer.phone.ilike(f"%{q}%")
        ).limit(10)
    )
    return result.scalars().all()


@router.get("/", response_model=List[CustomerOut])
async def list_customers(
    search: Optional[str] = None,
    city: Optional[str] = None,
    has_udhaar: Optional[bool] = None,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    q = select(Customer)
    if search:
        q = q.where(Customer.name.ilike(f"%{search}%") | Customer.phone.ilike(f"%{search}%"))
    if city:
        q = q.where(Customer.city.ilike(f"%{city}%"))
    if has_udhaar is True:
        q = q.where(Customer.credit_balance > 0)
    result = await db.execute(q.order_by(Customer.created_at.desc()).offset(skip).limit(limit))
    return result.scalars().all()


@router.post("/", response_model=CustomerOut, status_code=201)
async def create_customer(
    data: CustomerCreate,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    existing = await db.execute(select(Customer).where(Customer.phone == data.phone))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Phone number already registered")
    customer = Customer(**data.model_dump())
    db.add(customer)
    await db.commit()
    await db.refresh(customer)
    return customer


@router.get("/{customer_id}", response_model=CustomerOut)
async def get_customer(customer_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    result = await db.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.put("/{customer_id}", response_model=CustomerOut)
async def update_customer(
    customer_id: int,
    data: CustomerUpdate,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(get_current_staff),
):
    result = await db.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    update_data = data.model_dump(exclude_none=True)
    if "credit_limit" in update_data and current_staff.role not in (StaffRole.ADMIN, StaffRole.MANAGER):
        update_data.pop("credit_limit")
    for field, value in update_data.items():
        setattr(customer, field, value)
    await db.commit()
    await db.refresh(customer)
    return customer


@router.get("/{customer_id}/invoices", response_model=List[dict])
async def customer_invoices(
    customer_id: int,
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(
        select(Invoice).where(Invoice.customer_id == customer_id)
        .order_by(Invoice.created_at.desc()).offset(skip).limit(limit)
    )
    invoices = result.scalars().all()
    return [
        {
            "id": inv.id, "invoice_no": inv.invoice_no, "type": inv.type,
            "grand_total": float(inv.grand_total), "status": inv.status,
            "created_at": inv.created_at.isoformat() if inv.created_at else None,
        }
        for inv in invoices
    ]


@router.get("/{customer_id}/udhaars", response_model=List[UdhaarOut])
async def customer_udhaars(
    customer_id: int,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(
        select(Udhaar).where(Udhaar.customer_id == customer_id).order_by(Udhaar.created_at.desc())
    )
    return result.scalars().all()


@router.get("/{customer_id}/loyalty", response_model=List[LoyaltyTransactionOut])
async def customer_loyalty(
    customer_id: int,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(
        select(LoyaltyTransaction).where(LoyaltyTransaction.customer_id == customer_id)
        .order_by(LoyaltyTransaction.created_at.desc()).offset(skip).limit(limit)
    )
    return result.scalars().all()
