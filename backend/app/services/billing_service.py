from decimal import Decimal, ROUND_HALF_UP
from datetime import datetime, timezone, timedelta
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from app.models.billing import Invoice, InvoiceItem, Payment, Udhaar, InvoiceType, InvoiceStatus, PaymentMode, UdhaarStatus
from app.models.inventory import Item, Stock
from app.models.customers import Customer, LoyaltyTransaction, LoyaltyType
from app.models.settings import Setting
from app.schemas.billing import InvoiceCreate


async def _get_setting(db: AsyncSession, key: str, default: str = "") -> str:
    result = await db.execute(select(Setting).where(Setting.key == key))
    s = result.scalar_one_or_none()
    return s.value if s and s.value else default


async def _next_invoice_number(db: AsyncSession) -> str:
    prefix_setting = await _get_setting(db, "invoice_prefix", "INV")
    num_setting = await _get_setting(db, "invoice_next_number", "1")
    num = int(num_setting)
    invoice_no = f"{prefix_setting}-{num:05d}"
    # Increment
    result = await db.execute(select(Setting).where(Setting.key == "invoice_next_number"))
    s = result.scalar_one_or_none()
    if s:
        s.value = str(num + 1)
    else:
        db.add(Setting(key="invoice_next_number", value=str(num + 1)))
    return invoice_no


async def create_invoice(data: InvoiceCreate, staff_id: int, db: AsyncSession) -> Invoice:
    shop_state = await _get_setting(db, "shop_state", "Maharashtra")
    loyalty_rate = int(await _get_setting(db, "loyalty_rate", "1"))
    udhaar_due_days = int(await _get_setting(db, "udhaar_due_days", "30"))

    customer_state = data.customer_state or shop_state
    use_igst = customer_state.lower() != shop_state.lower()

    subtotal = Decimal("0")
    taxable_amt = Decimal("0")
    total_tax = Decimal("0")
    cgst_total = Decimal("0")
    sgst_total = Decimal("0")
    igst_total = Decimal("0")
    invoice_items_data = []

    is_sale = data.type == InvoiceType.SALE
    is_return = data.type == InvoiceType.RETURN
    is_estimate = data.type == InvoiceType.ESTIMATE

    # Validate and compute line items
    for line in data.items:
        result = await db.execute(select(Item).where(Item.id == line.item_id, Item.is_active == True))
        item = result.scalar_one_or_none()
        if not item:
            raise HTTPException(status_code=404, detail=f"Item {line.item_id} not found")

        stock = None
        if not is_estimate:
            stock_result = await db.execute(select(Stock).where(Stock.item_id == item.id))
            stock = stock_result.scalar_one_or_none()

        if is_sale and (stock is None or stock.qty_on_hand < line.qty):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Insufficient stock for {item.name}. Available: {stock.qty_on_hand if stock else 0}",
            )

        disc_price = line.unit_price * (1 - line.discount / 100)
        line_base = disc_price * line.qty
        tax_rate = Decimal(item.tax_slab) / 100
        tax_amt = (line_base * tax_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        line_total = line_base + tax_amt

        subtotal += line_base
        taxable_amt += line_base
        total_tax += tax_amt
        if use_igst:
            igst_total += tax_amt
        else:
            cgst_total += tax_amt / 2
            sgst_total += tax_amt / 2

        invoice_items_data.append({
            "item_id": item.id,
            "variant_id": line.variant_id,
            "item_name": item.name,
            "hsn_code": item.hsn_code,
            "qty": line.qty,
            "unit_price": line.unit_price,
            "discount": line.discount,
            "tax_slab": item.tax_slab,
            "tax_amt": tax_amt,
            "line_total": line_total.quantize(Decimal("0.01")),
            "stock": stock,
        })

    discount_amt = (subtotal * data.invoice_discount / 100).quantize(Decimal("0.01"))
    grand_total_pre = subtotal - discount_amt + total_tax
    grand_total_rounded = grand_total_pre.quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    round_off = grand_total_rounded - grand_total_pre

    amount_paid = sum(p.amount for p in data.payments)
    amount_due = grand_total_rounded - Decimal(str(amount_paid))

    invoice_no = await _next_invoice_number(db)

    invoice = Invoice(
        invoice_no=invoice_no,
        type=data.type,
        customer_id=data.customer_id,
        staff_id=staff_id,
        linked_invoice_id=data.linked_invoice_id,
        subtotal=subtotal.quantize(Decimal("0.01")),
        discount_amt=discount_amt,
        taxable_amt=taxable_amt.quantize(Decimal("0.01")),
        cgst=cgst_total.quantize(Decimal("0.01")),
        sgst=sgst_total.quantize(Decimal("0.01")),
        igst=igst_total.quantize(Decimal("0.01")),
        total_tax=total_tax.quantize(Decimal("0.01")),
        grand_total=grand_total_rounded,
        round_off=round_off.quantize(Decimal("0.01")),
        amount_paid=Decimal(str(amount_paid)),
        amount_due=max(amount_due, Decimal("0")),
        status=InvoiceStatus.PAID if amount_due <= 0 else InvoiceStatus.PARTIAL,
        notes=data.notes,
    )
    db.add(invoice)
    await db.flush()

    # Update stock based on invoice type
    for item_data in invoice_items_data:
        stock = item_data["stock"]

        if is_sale:
            await db.refresh(stock)
            if stock.qty_on_hand < item_data["qty"]:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Insufficient stock for {item_data['item_name']}. Available: {stock.qty_on_hand}",
                )
            stock.qty_on_hand -= item_data["qty"]
        elif is_return:
            if stock:
                await db.refresh(stock)
                stock.qty_on_hand += item_data["qty"]
            else:
                db.add(Stock(item_id=item_data["item_id"], variant_id=None, qty_on_hand=item_data["qty"]))
        # ESTIMATE: no stock changes

        db.add(InvoiceItem(
            invoice_id=invoice.id,
            item_id=item_data["item_id"],
            variant_id=item_data["variant_id"],
            item_name=item_data["item_name"],
            hsn_code=item_data["hsn_code"],
            qty=item_data["qty"],
            unit_price=item_data["unit_price"],
            discount=item_data["discount"],
            tax_slab=item_data["tax_slab"],
            tax_amt=item_data["tax_amt"],
            line_total=item_data["line_total"],
        ))

    # Payments
    for p in data.payments:
        db.add(Payment(invoice_id=invoice.id, mode=p.mode, amount=p.amount, reference=p.reference))

    # Udhaar & customer updates
    if data.customer_id:
        cust_result = await db.execute(select(Customer).where(Customer.id == data.customer_id))
        customer = cust_result.scalar_one_or_none()
        if customer:
            customer.visit_count = (customer.visit_count or 0) + 1
            customer.last_visit_at = datetime.now(timezone.utc)
            customer.total_purchases += grand_total_rounded

            if amount_due > 0:
                due_date = datetime.now(timezone.utc) + timedelta(days=udhaar_due_days)
                udhaar = Udhaar(
                    customer_id=customer.id,
                    invoice_id=invoice.id,
                    amount_original=grand_total_rounded,
                    amount_paid=Decimal(str(amount_paid)),
                    amount_due=amount_due,
                    status=UdhaarStatus.PARTIAL if amount_paid > 0 else UdhaarStatus.PENDING,
                    due_date=due_date,
                )
                db.add(udhaar)
                customer.credit_balance += amount_due

            if amount_paid > 0 and data.type == InvoiceType.SALE:
                points_earned = int(amount_paid / 100) * loyalty_rate
                if points_earned > 0:
                    customer.loyalty_points += points_earned
                    db.add(LoyaltyTransaction(
                        customer_id=customer.id,
                        invoice_id=invoice.id,
                        transaction_type=LoyaltyType.EARN,
                        points=points_earned,
                        balance_after=customer.loyalty_points,
                    ))

    await db.flush()
    return invoice


async def cancel_invoice(invoice_id: int, staff_id: int, db: AsyncSession) -> Invoice:
    result = await db.execute(select(Invoice).where(Invoice.id == invoice_id))
    invoice = result.scalar_one_or_none()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status == InvoiceStatus.CANCELLED:
        raise HTTPException(status_code=400, detail="Invoice already cancelled")

    # Restore stock
    items_result = await db.execute(select(InvoiceItem).where(InvoiceItem.invoice_id == invoice_id))
    for inv_item in items_result.scalars():
        stock_result = await db.execute(select(Stock).where(Stock.item_id == inv_item.item_id))
        stock = stock_result.scalar_one_or_none()
        if stock:
            stock.qty_on_hand += inv_item.qty

    # Settle udhaar
    if invoice.amount_due > 0 and invoice.customer_id:
        udhaar_result = await db.execute(select(Udhaar).where(Udhaar.invoice_id == invoice_id))
        udhaar = udhaar_result.scalar_one_or_none()
        if udhaar:
            udhaar.status = UdhaarStatus.SETTLED
            cust_result = await db.execute(select(Customer).where(Customer.id == invoice.customer_id))
            cust = cust_result.scalar_one_or_none()
            if cust:
                cust.credit_balance = max(Decimal("0"), cust.credit_balance - udhaar.amount_due)

    invoice.status = InvoiceStatus.CANCELLED
    await db.flush()
    return invoice
