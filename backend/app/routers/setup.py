"""
POST /setup/seed-sample-data

Clears all transactional data (items, customers, suppliers, invoices, POs)
and re-seeds realistic sample data for the requested business type.

Called by the registration wizard immediately after shop setup is saved.
Requires admin JWT.  Safe to call multiple times (idempotent for the
business-type datasets; each call replaces the previous sample data).
"""

from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_staff, require_roles
from app.models.billing import (
    Invoice, InvoiceItem, Payment, Udhaar,
    InvoiceStatus, InvoiceType, PaymentMode, UdhaarStatus,
)
from app.models.customers import Customer, LoyaltyTransaction
from app.models.inventory import (
    AdjustmentReason, Item, ItemCategory, ItemUnit,
    ItemVariant, Stock, StockAdjustment,
)
from app.models.procurement import (
    PurchaseOrder, PurchaseOrderItem, POStatus, Supplier,
)
from app.models.settings import Setting
from app.models.staff import Staff, StaffRole
from app.services.auth_service import get_pin_hash
from app.utils.shop_seed_data import SHOP_DATA

router = APIRouter(prefix="/setup", tags=["setup"])


# ── Request schema ────────────────────────────────────────────────────────────

class SeedRequest(BaseModel):
    business_type: str          # e.g. "GARMENTS"


# ── Helpers ───────────────────────────────────────────────────────────────────

def utc_now(delta_days: int = 0, delta_hours: int = 0) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=delta_days, hours=delta_hours)


CATEGORY_MAP = {
    "GARMENT":   ItemCategory.GARMENT,
    "FABRIC":    ItemCategory.FABRIC,
    "ACCESSORY": ItemCategory.ACCESSORY,
}

UNIT_MAP = {
    "PIECE": ItemUnit.PIECE,
    "METRE": ItemUnit.METRE,
    "SET":   ItemUnit.SET,
    "KG":    ItemUnit.KG,
    "ROLL":  ItemUnit.ROLL,
}

PAYMENT_MODES = [PaymentMode.CASH, PaymentMode.UPI, PaymentMode.CARD, PaymentMode.UPI, PaymentMode.CASH]


# ── Main endpoint ─────────────────────────────────────────────────────────────

@router.post("/seed-sample-data")
async def seed_sample_data(
    body: SeedRequest,
    db: AsyncSession = Depends(get_db),
    current_staff: Staff = Depends(require_roles(StaffRole.ADMIN)),
):
    biz = body.business_type.upper()
    if biz not in SHOP_DATA:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown business type '{biz}'. Valid: {list(SHOP_DATA.keys())}",
        )

    data = SHOP_DATA[biz]

    # ── 1. Wipe existing sample data ──────────────────────────────────────────
    # Delete in FK-safe order
    await db.execute(delete(LoyaltyTransaction))
    await db.execute(delete(Udhaar))
    await db.execute(delete(Payment))
    await db.execute(delete(InvoiceItem))
    await db.execute(delete(Invoice))
    await db.execute(delete(PurchaseOrderItem))
    await db.execute(delete(PurchaseOrder))
    await db.execute(delete(StockAdjustment))
    await db.execute(delete(Stock))
    await db.execute(delete(ItemVariant))
    await db.execute(delete(Item))
    await db.execute(delete(Supplier))
    await db.execute(delete(Customer))
    await db.commit()

    # ── 2. Update shop-type settings ─────────────────────────────────────────
    for key, value in data["settings"].items():
        result = await db.execute(select(Setting).where(Setting.key == key))
        s = result.scalar_one_or_none()
        if s:
            s.value = value
        else:
            db.add(Setting(key=key, value=value))
    await db.commit()

    # ── 3. Seed suppliers ────────────────────────────────────────────────────
    supplier_objs = []
    for sd in data["suppliers"]:
        sup = Supplier(
            name=sd["name"],
            phone=sd.get("phone"),
            gstin=sd.get("gstin"),
            city=sd.get("city"),
            address=sd.get("address", ""),
            balance=Decimal("0"),
        )
        db.add(sup)
        supplier_objs.append(sup)
    await db.flush()

    # ── 4. Seed items + variants + stock ─────────────────────────────────────
    item_objs = []
    for idx, it in enumerate(data["items"]):
        category_str = it["category"]
        unit_str     = it["unit"]

        new_item = Item(
            sku=it["sku"],
            name=it["name"],
            category=CATEGORY_MAP.get(category_str, ItemCategory.ACCESSORY),
            unit=UNIT_MAP.get(unit_str, ItemUnit.PIECE),
            hsn_code=it.get("hsn_code"),
            cost_price=it["cost_price"],
            selling_price=it["selling_price"],
            mrp=it.get("mrp", it["selling_price"]),
            tax_slab=it.get("tax_slab", 5),
            reorder_level=it.get("reorder_level", 10),
            has_variants=it.get("has_variants", False),
            brand=it.get("brand"),
            is_active=True,
        )
        db.add(new_item)
        await db.flush()

        stock_qty = it.get("stock_qty", Decimal("20"))

        if it.get("has_variants") and it.get("variants"):
            # Create stock per variant
            for v in it["variants"]:
                variant = ItemVariant(
                    item_id=new_item.id,
                    size=v.get("size"),
                    color=v.get("color"),
                    cost_price=new_item.cost_price,
                    selling_price=new_item.selling_price,
                )
                db.add(variant)
                await db.flush()
                db.add(Stock(variant_id=variant.id, qty_on_hand=Decimal("4")))
        else:
            db.add(Stock(item_id=new_item.id, qty_on_hand=stock_qty))

        item_objs.append(new_item)

    await db.flush()

    # ── 5. Seed customers ────────────────────────────────────────────────────
    customer_objs = []
    for cd in data["customers"]:
        cust = Customer(
            name=cd["name"],
            phone=cd["phone"],
            city=cd.get("city"),
            credit_limit=cd.get("credit_limit", Decimal("0")),
            loyalty_points=cd.get("loyalty_points", 0),
            total_purchases=Decimal("0"),
            visit_count=0,
            notes=cd.get("notes"),
        )
        db.add(cust)
        customer_objs.append(cust)
    await db.flush()

    # ── 6. Seed purchase orders ──────────────────────────────────────────────
    admin_id = current_staff.id
    po_count = min(len(supplier_objs), 3)

    for po_idx in range(po_count):
        sup = supplier_objs[po_idx % len(supplier_objs)]
        # pick 3 items per PO cycling through the list
        po_items_slice = item_objs[(po_idx * 3) % len(item_objs):(po_idx * 3 + 3) % len(item_objs) + 1]
        if not po_items_slice:
            po_items_slice = item_objs[:3]

        total_amount = Decimal("0")
        po = PurchaseOrder(
            po_number=f"PO-2025-{1001 + po_idx}",
            supplier_id=sup.id,
            staff_id=admin_id,
            status=POStatus.RECEIVED if po_idx < 2 else POStatus.SENT,
            total_amount=Decimal("0"),
            ordered_at=utc_now(delta_days=14 - po_idx * 4),
            expected_at=utc_now(delta_days=7 - po_idx * 4),
            received_at=utc_now(delta_days=8 - po_idx * 4) if po_idx < 2 else None,
        )
        db.add(po)
        await db.flush()

        for it_obj in po_items_slice:
            qty = Decimal("10")
            cost = it_obj.cost_price
            db.add(PurchaseOrderItem(
                po_id=po.id,
                item_id=it_obj.id,
                qty_ordered=qty,
                qty_received=qty if po.status == POStatus.RECEIVED else Decimal("0"),
                cost_price=cost,
            ))
            total_amount += qty * cost

        po.total_amount = total_amount
    await db.flush()

    # ── 7. Seed recent invoices ───────────────────────────────────────────────
    inv_prefix = data["settings"].get("invoice_prefix", "INV")
    invoice_seeds = _build_invoice_seeds(biz, item_objs, customer_objs)

    for inv_idx, seed in enumerate(invoice_seeds):
        customer = seed.get("customer")  # Customer obj or None (walk-in)
        items_for_inv = seed["items"]    # list of (Item, qty, unit_price, disc%)

        subtotal     = Decimal("0")
        taxable_amt  = Decimal("0")
        total_tax    = Decimal("0")
        cgst_total   = Decimal("0")
        sgst_total   = Decimal("0")
        inv_item_rows = []

        for it_obj, qty, unit_price, disc_pct in items_for_inv:
            disc_price  = unit_price * (1 - Decimal(str(disc_pct)) / 100)
            line_base   = (disc_price * qty).quantize(Decimal("0.01"), ROUND_HALF_UP)
            tax_rate    = Decimal(it_obj.tax_slab) / 100
            tax_amt     = (line_base * tax_rate).quantize(Decimal("0.01"), ROUND_HALF_UP)
            cgst_amt    = (tax_amt / 2).quantize(Decimal("0.01"), ROUND_HALF_UP)
            sgst_amt    = tax_amt - cgst_amt
            line_total  = line_base + tax_amt

            subtotal    += line_base
            taxable_amt += line_base
            total_tax   += tax_amt
            cgst_total  += cgst_amt
            sgst_total  += sgst_amt

            inv_item_rows.append(dict(
                item=it_obj, qty=qty, unit_price=unit_price,
                discount=Decimal(str(disc_pct)), tax_slab=it_obj.tax_slab,
                tax_amt=tax_amt, line_total=line_total,
            ))

        grand_total  = subtotal + total_tax
        amount_paid  = seed.get("amount_paid", grand_total)
        amount_due   = grand_total - amount_paid
        inv_status   = InvoiceStatus.PAID if amount_due <= 0 else InvoiceStatus.PARTIAL

        days_ago = seed.get("days_ago", inv_idx * 2)
        inv_time = utc_now(delta_days=days_ago)

        invoice = Invoice(
            invoice_no=f"{inv_prefix}-{10001 + inv_idx:05d}",
            type=InvoiceType.SALE,
            customer_id=customer.id if customer else None,
            staff_id=admin_id,
            subtotal=subtotal,
            discount_amt=Decimal("0"),
            taxable_amt=taxable_amt,
            cgst=cgst_total,
            sgst=sgst_total,
            igst=Decimal("0"),
            total_tax=total_tax,
            grand_total=grand_total,
            round_off=Decimal("0"),
            amount_paid=amount_paid,
            amount_due=amount_due,
            status=inv_status,
            created_at=inv_time,
        )
        db.add(invoice)
        await db.flush()

        # InvoiceItems
        for row in inv_item_rows:
            db.add(InvoiceItem(
                invoice_id=invoice.id,
                item_id=row["item"].id,
                item_name=row["item"].name,
                hsn_code=row["item"].hsn_code,
                qty=row["qty"],
                unit_price=row["unit_price"],
                discount=row["discount"],
                tax_slab=row["tax_slab"],
                tax_amt=row["tax_amt"],
                line_total=row["line_total"],
            ))

        # Payment
        pay_mode = PAYMENT_MODES[inv_idx % len(PAYMENT_MODES)]
        db.add(Payment(
            invoice_id=invoice.id,
            mode=pay_mode,
            amount=amount_paid,
            paid_at=inv_time,
        ))

        # Update customer stats
        if customer:
            customer.total_purchases += grand_total
            customer.visit_count += 1
            customer.last_visit_at = inv_time

        # Udhaar if partial payment
        if amount_due > 0 and customer:
            db.add(Udhaar(
                customer_id=customer.id,
                invoice_id=invoice.id,
                amount_original=amount_due,
                amount_paid=Decimal("0"),
                amount_due=amount_due,
                status=UdhaarStatus.PENDING,
                due_date=inv_time + timedelta(days=30),
                created_at=inv_time,
            ))

    await db.commit()

    # Count what was seeded
    item_count     = len(item_objs)
    customer_count = len(customer_objs)
    supplier_count = len(supplier_objs)
    invoice_count  = len(invoice_seeds)

    return {
        "status": "ok",
        "business_type": biz,
        "seeded": {
            "items":     item_count,
            "customers": customer_count,
            "suppliers": supplier_count,
            "invoices":  invoice_count,
        },
    }


# ── Invoice seed builders ──────────────────────────────────────────────────────

def _build_invoice_seeds(biz: str, items: list, customers: list) -> list:
    """
    Returns a list of invoice seed dicts.
    Each dict: { customer: Customer|None, items: [(Item,qty,price,disc%)],
                 amount_paid: Decimal|None, days_ago: int }
    """
    seeds = []

    def c(i):   return customers[i] if i < len(customers) else None
    def it(i):  return items[i % len(items)]

    if biz == "GARMENTS":
        seeds = [
            {"customer": c(0), "days_ago": 1,  "items": [(it(0), Decimal("2"), it(0).selling_price, 0),
                                                           (it(6), Decimal("3"), it(6).selling_price, 5)]},
            {"customer": c(1), "days_ago": 2,  "items": [(it(3), Decimal("5"), it(3).selling_price, 0),
                                                           (it(4), Decimal("3"), it(4).selling_price, 0)]},
            {"customer": c(2), "days_ago": 3,  "items": [(it(1), Decimal("1"), it(1).selling_price, 0)]},
            {"customer": None, "days_ago": 4,  "items": [(it(2), Decimal("2"), it(2).selling_price, 10)]},
            {"customer": c(3), "days_ago": 6,  "amount_paid": Decimal("1500"),
             "items": [(it(10), Decimal("1"), it(10).selling_price, 0),
                       (it(7),  Decimal("2"), it(7).selling_price,  0)]},
            {"customer": c(4), "days_ago": 8,  "items": [(it(8), Decimal("3"), it(8).selling_price, 0)]},
            {"customer": None, "days_ago": 10, "items": [(it(5), Decimal("10"), it(5).selling_price, 2)]},
            {"customer": c(5), "days_ago": 12, "items": [(it(0), Decimal("5"), it(0).selling_price, 8),
                                                           (it(2), Decimal("4"), it(2).selling_price, 8)]},
            {"customer": c(6), "days_ago": 15, "items": [(it(1), Decimal("2"), it(1).selling_price, 0)]},
            {"customer": None, "days_ago": 18, "items": [(it(3), Decimal("8"), it(3).selling_price, 0)]},
        ]

    elif biz == "RESTAURANT":
        seeds = [
            {"customer": c(0), "days_ago": 0, "items": [(it(0), Decimal("5"), it(0).selling_price, 0),
                                                          (it(5), Decimal("10"), it(5).selling_price, 0)]},
            {"customer": None,  "days_ago": 0, "items": [(it(1), Decimal("2"), it(1).selling_price, 0),
                                                          (it(8), Decimal("4"), it(8).selling_price, 0)]},
            {"customer": c(1),  "days_ago": 1, "items": [(it(2), Decimal("4"), it(2).selling_price, 0),
                                                          (it(6), Decimal("2"), it(6).selling_price, 0)]},
            {"customer": c(4),  "days_ago": 1, "items": [(it(0), Decimal("20"), it(0).selling_price, 5)]},
            {"customer": None,  "days_ago": 2, "items": [(it(3), Decimal("2"), it(3).selling_price, 0),
                                                          (it(7), Decimal("3"), it(7).selling_price, 0)]},
            {"customer": c(2),  "days_ago": 3, "items": [(it(9), Decimal("2"), it(9).selling_price, 0),
                                                          (it(5), Decimal("4"), it(5).selling_price, 0)]},
            {"customer": None,  "days_ago": 3, "items": [(it(4), Decimal("10"), it(4).selling_price, 0)]},
            {"customer": c(5),  "days_ago": 5, "items": [(it(0), Decimal("10"), it(0).selling_price, 10),
                                                          (it(1), Decimal("8"), it(1).selling_price, 10)]},
        ]

    elif biz == "PHARMACY":
        seeds = [
            {"customer": c(0), "days_ago": 0, "items": [(it(0), Decimal("3"), it(0).selling_price, 0),
                                                          (it(4), Decimal("2"), it(4).selling_price, 0)]},
            {"customer": None,  "days_ago": 0, "items": [(it(5), Decimal("1"), it(5).selling_price, 0),
                                                          (it(7), Decimal("2"), it(7).selling_price, 0)]},
            {"customer": c(1),  "days_ago": 1, "items": [(it(9), Decimal("4"), it(9).selling_price, 0),
                                                          (it(8), Decimal("10"), it(8).selling_price, 0)]},
            {"customer": c(2),  "days_ago": 2, "amount_paid": Decimal("500"),
             "items": [(it(1), Decimal("5"), it(1).selling_price, 0),
                       (it(2), Decimal("3"), it(2).selling_price, 0),
                       (it(10), Decimal("2"), it(10).selling_price, 0)]},
            {"customer": c(3),  "days_ago": 3, "items": [(it(6), Decimal("2"), it(6).selling_price, 0)]},
            {"customer": None,  "days_ago": 4, "items": [(it(11), Decimal("3"), it(11).selling_price, 0),
                                                          (it(12), Decimal("2"), it(12).selling_price, 0)]},
            {"customer": c(4),  "days_ago": 5, "items": [(it(3), Decimal("1"), it(3).selling_price, 0),
                                                          (it(4), Decimal("2"), it(4).selling_price, 0)]},
            {"customer": c(5),  "days_ago": 7, "items": [(it(0), Decimal("20"), it(0).selling_price, 5),
                                                          (it(9), Decimal("15"), it(9).selling_price, 5)]},
        ]

    elif biz == "GROCERY":
        seeds = [
            {"customer": c(0), "days_ago": 0,  "items": [(it(0), Decimal("2"), it(0).selling_price, 0),
                                                           (it(1), Decimal("2"), it(1).selling_price, 0),
                                                           (it(3), Decimal("3"), it(3).selling_price, 0)]},
            {"customer": None,  "days_ago": 0,  "items": [(it(5), Decimal("5"), it(5).selling_price, 0),
                                                           (it(4), Decimal("3"), it(4).selling_price, 0)]},
            {"customer": c(5),  "days_ago": 1,  "items": [(it(0), Decimal("10"), it(0).selling_price, 5),
                                                           (it(1), Decimal("10"), it(1).selling_price, 5),
                                                           (it(2), Decimal("5"),  it(2).selling_price, 3)]},
            {"customer": c(1),  "days_ago": 2,  "amount_paid": Decimal("300"),
             "items": [(it(7), Decimal("2"), it(7).selling_price, 0),
                       (it(8), Decimal("3"), it(8).selling_price, 0)]},
            {"customer": c(2),  "days_ago": 3,  "items": [(it(10), Decimal("2"), it(10).selling_price, 0),
                                                           (it(11), Decimal("1"), it(11).selling_price, 0)]},
            {"customer": None,  "days_ago": 4,  "items": [(it(6), Decimal("2"), it(6).selling_price, 0)]},
            {"customer": c(6),  "days_ago": 5,  "items": [(it(9), Decimal("5"), it(9).selling_price, 0),
                                                           (it(4), Decimal("5"), it(4).selling_price, 0)]},
            {"customer": c(3),  "days_ago": 7,  "items": [(it(0), Decimal("5"), it(0).selling_price, 0),
                                                           (it(2), Decimal("3"), it(2).selling_price, 0)]},
        ]

    elif biz == "ELECTRONICS":
        seeds = [
            {"customer": c(0), "days_ago": 0,  "items": [(it(0), Decimal("1"), it(0).selling_price, 0)]},
            {"customer": None,  "days_ago": 0,  "items": [(it(3), Decimal("2"), it(3).selling_price, 0),
                                                           (it(4), Decimal("1"), it(4).selling_price, 0)]},
            {"customer": c(2),  "days_ago": 1,  "items": [(it(7), Decimal("5"), it(7).selling_price, 5),
                                                           (it(8), Decimal("3"), it(8).selling_price, 5)]},
            {"customer": c(1),  "days_ago": 2,  "items": [(it(1), Decimal("1"), it(1).selling_price, 0)]},
            {"customer": c(4),  "days_ago": 3,  "amount_paid": Decimal("5000"),
             "items": [(it(2), Decimal("2"), it(2).selling_price, 3),
                       (it(5), Decimal("2"), it(5).selling_price, 0)]},
            {"customer": None,  "days_ago": 5,  "items": [(it(9), Decimal("5"), it(9).selling_price, 0),
                                                           (it(10), Decimal("10"), it(10).selling_price, 0)]},
            {"customer": c(5),  "days_ago": 7,  "items": [(it(0), Decimal("1"), it(0).selling_price, 2),
                                                           (it(4), Decimal("1"), it(4).selling_price, 0)]},
            {"customer": c(3),  "days_ago": 10, "items": [(it(6), Decimal("2"), it(6).selling_price, 5)]},
        ]

    elif biz == "SALON":
        seeds = [
            {"customer": c(0), "days_ago": 0,  "items": [(it(2), Decimal("1"), it(2).selling_price, 0)]},
            {"customer": c(2),  "days_ago": 0,  "items": [(it(3), Decimal("1"), it(3).selling_price, 0),
                                                           (it(0), Decimal("1"), it(0).selling_price, 0)]},
            {"customer": None,  "days_ago": 1,  "items": [(it(1), Decimal("2"), it(1).selling_price, 0),
                                                           (it(11), Decimal("2"), it(11).selling_price, 0)]},
            {"customer": c(3),  "days_ago": 2,  "items": [(it(1), Decimal("1"), it(1).selling_price, 0)]},
            {"customer": c(1),  "days_ago": 3,  "items": [(it(4), Decimal("1"), it(4).selling_price, 0),
                                                           (it(5), Decimal("1"), it(5).selling_price, 0),
                                                           (it(0), Decimal("1"), it(0).selling_price, 0)]},
            {"customer": c(5),  "days_ago": 5,  "amount_paid": Decimal("3000"),
             "items": [(it(2), Decimal("2"), it(2).selling_price, 10),
                       (it(3), Decimal("2"), it(3).selling_price, 10),
                       (it(4), Decimal("2"), it(4).selling_price, 10)]},
            {"customer": c(4),  "days_ago": 7,  "items": [(it(10), Decimal("1"), it(10).selling_price, 0),
                                                           (it(0),  Decimal("1"), it(0).selling_price, 0)]},
            {"customer": None,  "days_ago": 9,  "items": [(it(6), Decimal("1"), it(6).selling_price, 0),
                                                           (it(8), Decimal("2"), it(8).selling_price, 0)]},
        ]

    elif biz == "HARDWARE":
        seeds = [
            {"customer": c(0), "days_ago": 0,  "items": [(it(5), Decimal("20"), it(5).selling_price, 0),
                                                           (it(2), Decimal("2"), it(2).selling_price, 5)]},
            {"customer": c(2),  "days_ago": 1,  "items": [(it(1), Decimal("2"), it(1).selling_price, 0),
                                                           (it(7), Decimal("10"), it(7).selling_price, 0)]},
            {"customer": c(1),  "days_ago": 2,  "amount_paid": Decimal("2000"),
             "items": [(it(0), Decimal("5"), it(0).selling_price, 0),
                       (it(6), Decimal("3"), it(6).selling_price, 0)]},
            {"customer": None,  "days_ago": 3,  "items": [(it(4), Decimal("1"), it(4).selling_price, 0),
                                                           (it(8), Decimal("3"), it(8).selling_price, 0)]},
            {"customer": c(3),  "days_ago": 5,  "items": [(it(3), Decimal("1"), it(3).selling_price, 0),
                                                           (it(5), Decimal("5"), it(5).selling_price, 0)]},
            {"customer": c(4),  "days_ago": 7,  "items": [(it(9), Decimal("2"), it(9).selling_price, 0),
                                                           (it(10), Decimal("3"), it(10).selling_price, 0)]},
            {"customer": c(0),  "days_ago": 10, "items": [(it(2), Decimal("3"), it(2).selling_price, 8),
                                                           (it(3), Decimal("2"), it(3).selling_price, 8)]},
            {"customer": None,  "days_ago": 12, "items": [(it(11), Decimal("2"), it(11).selling_price, 0)]},
        ]

    else:  # FOOTWEAR
        seeds = [
            {"customer": c(0), "days_ago": 0,  "items": [(it(0), Decimal("1"), it(0).selling_price, 0)]},
            {"customer": None,  "days_ago": 0,  "items": [(it(3), Decimal("3"), it(3).selling_price, 0),
                                                           (it(6), Decimal("2"), it(6).selling_price, 0)]},
            {"customer": c(1),  "days_ago": 1,  "items": [(it(1), Decimal("2"), it(1).selling_price, 10)]},
            {"customer": c(4),  "days_ago": 2,  "amount_paid": Decimal("3000"),
             "items": [(it(2), Decimal("5"), it(2).selling_price, 5),
                       (it(3), Decimal("10"), it(3).selling_price, 5)]},
            {"customer": c(2),  "days_ago": 3,  "items": [(it(4), Decimal("3"), it(4).selling_price, 0)]},
            {"customer": c(5),  "days_ago": 5,  "items": [(it(0), Decimal("3"), it(0).selling_price, 8),
                                                           (it(2), Decimal("5"), it(2).selling_price, 8),
                                                           (it(5), Decimal("4"), it(5).selling_price, 8)]},
            {"customer": c(3),  "days_ago": 7,  "items": [(it(1), Decimal("1"), it(1).selling_price, 0),
                                                           (it(6), Decimal("1"), it(6).selling_price, 0)]},
            {"customer": None,  "days_ago": 10, "items": [(it(7), Decimal("3"), it(7).selling_price, 0),
                                                           (it(8), Decimal("2"), it(8).selling_price, 0)]},
        ]

    return seeds
