from decimal import Decimal
import pytest
from sqlalchemy import select

from app.models.inventory import Stock
from app.models.billing import InvoiceType, InvoiceStatus, PaymentMode
from app.models.settings import Setting
from app.schemas.billing import InvoiceCreate, InvoiceItemCreate, PaymentCreate
from app.services.billing_service import create_invoice, cancel_invoice


def _sale_payload(item_id: int, qty=1, paid=True) -> InvoiceCreate:
    payments = [PaymentCreate(mode=PaymentMode.CASH, amount=Decimal("210"))] if paid else []
    return InvoiceCreate(
        type=InvoiceType.SALE,
        items=[InvoiceItemCreate(item_id=item_id, qty=Decimal(qty), unit_price=Decimal("200"))],
        payments=payments,
    )


def _estimate_payload(item_id: int) -> InvoiceCreate:
    return InvoiceCreate(
        type=InvoiceType.ESTIMATE,
        items=[InvoiceItemCreate(item_id=item_id, qty=Decimal("2"), unit_price=Decimal("200"))],
        payments=[],
    )


@pytest.mark.asyncio
async def test_sale_invoice_deducts_stock(db_session, admin_staff, test_item, invoice_settings):
    payload = _sale_payload(test_item.id)
    invoice = await create_invoice(payload, admin_staff.id, db_session)
    await db_session.commit()

    result = await db_session.execute(select(Stock).where(Stock.item_id == test_item.id))
    stock = result.scalar_one()
    assert stock.qty_on_hand == Decimal("49")
    assert invoice.status == InvoiceStatus.PAID


@pytest.mark.asyncio
async def test_estimate_does_not_affect_stock(db_session, admin_staff, test_item, invoice_settings):
    payload = _estimate_payload(test_item.id)
    await create_invoice(payload, admin_staff.id, db_session)
    await db_session.commit()

    result = await db_session.execute(select(Stock).where(Stock.item_id == test_item.id))
    stock = result.scalar_one()
    assert stock.qty_on_hand == Decimal("50")


@pytest.mark.asyncio
async def test_insufficient_stock_raises_409(db_session, admin_staff, test_item, invoice_settings):
    from fastapi import HTTPException
    payload = _sale_payload(test_item.id, qty=999)
    with pytest.raises(HTTPException) as exc_info:
        await create_invoice(payload, admin_staff.id, db_session)
    assert exc_info.value.status_code == 409


@pytest.mark.asyncio
async def test_partial_payment_creates_udhaar(db_session, admin_staff, test_item, invoice_settings):
    from app.models.customers import Customer
    from app.models.billing import Udhaar

    customer = Customer(name="Test Customer", phone="9999999999")
    db_session.add(customer)
    await db_session.flush()

    payload = InvoiceCreate(
        type=InvoiceType.SALE,
        customer_id=customer.id,
        items=[InvoiceItemCreate(item_id=test_item.id, qty=Decimal("1"), unit_price=Decimal("200"))],
        payments=[PaymentCreate(mode=PaymentMode.CASH, amount=Decimal("100"))],
    )
    invoice = await create_invoice(payload, admin_staff.id, db_session)
    await db_session.commit()

    assert invoice.status == InvoiceStatus.PARTIAL
    udhaar_result = await db_session.execute(select(Udhaar).where(Udhaar.invoice_id == invoice.id))
    udhaar = udhaar_result.scalar_one_or_none()
    assert udhaar is not None
    assert udhaar.amount_due > 0


@pytest.mark.asyncio
async def test_invoice_numbers_increment(db_session, admin_staff, test_item, invoice_settings):
    p1 = _sale_payload(test_item.id)
    inv1 = await create_invoice(p1, admin_staff.id, db_session)
    await db_session.commit()

    # Add more stock before second invoice
    result = await db_session.execute(select(Stock).where(Stock.item_id == test_item.id))
    stock = result.scalar_one()
    stock.qty_on_hand = Decimal("50")
    await db_session.commit()

    p2 = _sale_payload(test_item.id)
    inv2 = await create_invoice(p2, admin_staff.id, db_session)
    await db_session.commit()

    assert inv1.invoice_no != inv2.invoice_no
    assert inv1.invoice_no == "INV-00001"
    assert inv2.invoice_no == "INV-00002"


@pytest.mark.asyncio
async def test_cancel_invoice_restores_stock(db_session, admin_staff, test_item, invoice_settings):
    payload = _sale_payload(test_item.id)
    invoice = await create_invoice(payload, admin_staff.id, db_session)
    await db_session.commit()

    stock_result = await db_session.execute(select(Stock).where(Stock.item_id == test_item.id))
    assert stock_result.scalar_one().qty_on_hand == Decimal("49")

    await cancel_invoice(invoice.id, admin_staff.id, db_session)
    await db_session.commit()

    stock_result2 = await db_session.execute(select(Stock).where(Stock.item_id == test_item.id))
    assert stock_result2.scalar_one().qty_on_hand == Decimal("50")


@pytest.mark.asyncio
async def test_return_invoice_adds_stock(db_session, admin_staff, test_item, invoice_settings):
    payload = InvoiceCreate(
        type=InvoiceType.RETURN,
        items=[InvoiceItemCreate(item_id=test_item.id, qty=Decimal("5"), unit_price=Decimal("200"))],
        payments=[],
    )
    await create_invoice(payload, admin_staff.id, db_session)
    await db_session.commit()

    result = await db_session.execute(select(Stock).where(Stock.item_id == test_item.id))
    assert result.scalar_one().qty_on_hand == Decimal("55")
