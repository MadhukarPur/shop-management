import io
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.billing import Invoice, InvoiceItem, Payment, Udhaar, InvoiceStatus, PaymentMode, UdhaarStatus
from app.models.customers import Customer, LoyaltyTransaction
from app.models.staff import Staff, StaffRole
from app.schemas.billing import InvoiceCreate, InvoiceOut, UdhaarOut, UdhaarSettleRequest, AddPaymentRequest
from app.services.billing_service import create_invoice, cancel_invoice
from app.dependencies import get_current_staff, require_roles

router = APIRouter(prefix="/billing", tags=["billing"])
udhaar_router = APIRouter(prefix="/udhaar", tags=["udhaar"])


def _inv_opts():
    return [selectinload(Invoice.items), selectinload(Invoice.payments)]


async def _get_inv(db: AsyncSession, invoice_id: int) -> Invoice:
    r = await db.execute(
        select(Invoice).options(*_inv_opts()).where(Invoice.id == invoice_id)
    )
    inv = r.scalar_one_or_none()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return inv


@router.post("/invoices/", response_model=InvoiceOut, status_code=201)
async def new_invoice(
    data: InvoiceCreate,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(get_current_staff),
):
    try:
        invoice = await create_invoice(data, current_staff.id, db)
        await db.commit()
    except Exception:
        await db.rollback()
        raise
    return await _get_inv(db, invoice.id)


@router.get("/invoices/next-number")
async def next_invoice_number(db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    from app.models.settings import Setting
    prefix_r = await db.execute(select(Setting).where(Setting.key == "invoice_prefix"))
    num_r = await db.execute(select(Setting).where(Setting.key == "invoice_next_number"))
    prefix_s = prefix_r.scalar_one_or_none()
    num_s = num_r.scalar_one_or_none()
    prefix = prefix_s.value if prefix_s else "INV"
    num = int(num_s.value) if num_s else 1
    return {"next_number": f"{prefix}-{num:05d}"}


@router.get("/invoices/", response_model=List[InvoiceOut])
async def list_invoices(
    type: Optional[str] = None,
    status: Optional[str] = None,
    customer_id: Optional[int] = None,
    staff_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    q = select(Invoice).options(*_inv_opts())
    if type:
        q = q.where(Invoice.type == type)
    if status:
        q = q.where(Invoice.status == status)
    if customer_id:
        q = q.where(Invoice.customer_id == customer_id)
    if staff_id:
        q = q.where(Invoice.staff_id == staff_id)
    q = q.order_by(Invoice.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(q)
    return result.scalars().all()


@router.get("/invoices/{invoice_id}", response_model=InvoiceOut)
async def get_invoice(invoice_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    return await _get_inv(db, invoice_id)


@router.post("/invoices/{invoice_id}/cancel", response_model=InvoiceOut)
async def cancel_invoice_endpoint(
    invoice_id: int,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(require_roles(StaffRole.ADMIN, StaffRole.MANAGER)),
):
    try:
        invoice = await cancel_invoice(invoice_id, current_staff.id, db)
        await db.commit()
    except Exception:
        await db.rollback()
        raise
    return await _get_inv(db, invoice.id)


@router.get("/invoices/{invoice_id}/pdf")
async def get_invoice_pdf(invoice_id: int, db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    from app.utils.pdf_generator import generate_invoice_pdf
    pdf_bytes = await generate_invoice_pdf(invoice_id, db)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=INV-{invoice_id}.pdf"},
    )


@router.post("/invoices/{invoice_id}/payment", response_model=InvoiceOut)
async def add_payment(
    invoice_id: int,
    data: AddPaymentRequest,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(select(Invoice).where(Invoice.id == invoice_id))
    inv = result.scalar_one_or_none()
    if not inv or inv.status != InvoiceStatus.PARTIAL:
        raise HTTPException(status_code=400, detail="Invoice is not in PARTIAL status")
    payment = Payment(invoice_id=inv.id, mode=data.mode, amount=data.amount, reference=data.reference)
    db.add(payment)
    inv.amount_paid += data.amount
    inv.amount_due = max(inv.grand_total - inv.amount_paid, 0)
    if inv.amount_due <= 0:
        inv.status = InvoiceStatus.PAID
        if inv.customer_id:
            udhaar_r = await db.execute(select(Udhaar).where(Udhaar.invoice_id == inv.id))
            udhaar = udhaar_r.scalar_one_or_none()
            if udhaar:
                udhaar.status = UdhaarStatus.SETTLED
                udhaar.amount_paid = udhaar.amount_original
                udhaar.amount_due = 0
                cust_r = await db.execute(select(Customer).where(Customer.id == inv.customer_id))
                cust = cust_r.scalar_one_or_none()
                if cust:
                    from decimal import Decimal
                    cust.credit_balance = max(Decimal("0"), cust.credit_balance - data.amount)
    await db.commit()
    return await _get_inv(db, invoice_id)


# Udhaar routes
@udhaar_router.get("/", response_model=List[UdhaarOut])
async def list_udhaars(
    status: Optional[str] = None,
    customer_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    q = select(Udhaar)
    if status:
        q = q.where(Udhaar.status == status)
    if customer_id:
        q = q.where(Udhaar.customer_id == customer_id)
    result = await db.execute(q.order_by(Udhaar.created_at.desc()).offset(skip).limit(limit))
    return result.scalars().all()


@udhaar_router.post("/{udhaar_id}/settle", response_model=UdhaarOut)
async def settle_udhaar(
    udhaar_id: int,
    data: UdhaarSettleRequest,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    result = await db.execute(select(Udhaar).where(Udhaar.id == udhaar_id))
    udhaar = result.scalar_one_or_none()
    if not udhaar or udhaar.status == UdhaarStatus.SETTLED:
        raise HTTPException(status_code=400, detail="Udhaar not found or already settled")

    settle_amt = min(data.amount, udhaar.amount_due)
    udhaar.amount_paid += settle_amt
    udhaar.amount_due -= settle_amt
    udhaar.status = UdhaarStatus.SETTLED if udhaar.amount_due <= 0 else UdhaarStatus.PARTIAL

    inv_r = await db.execute(select(Invoice).where(Invoice.id == udhaar.invoice_id))
    inv = inv_r.scalar_one_or_none()
    if inv:
        payment = Payment(invoice_id=inv.id, mode=data.mode, amount=settle_amt, reference=data.reference)
        db.add(payment)
        inv.amount_paid += settle_amt
        inv.amount_due = max(inv.grand_total - inv.amount_paid, 0)
        if inv.amount_due <= 0:
            inv.status = InvoiceStatus.PAID

    cust_r = await db.execute(select(Customer).where(Customer.id == udhaar.customer_id))
    cust = cust_r.scalar_one_or_none()
    if cust:
        from decimal import Decimal
        cust.credit_balance = max(Decimal("0"), cust.credit_balance - settle_amt)

    await db.commit()
    await db.refresh(udhaar)
    return udhaar
