from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, text

from app.database import get_db
from app.models.billing import Invoice, InvoiceItem, InvoiceType, InvoiceStatus, Payment, Udhaar, UdhaarStatus
from app.models.inventory import Item, Stock
from app.models.customers import Customer
from app.dependencies import get_current_staff

router = APIRouter(prefix="/reports", tags=["reports"])

# SQLite date-truncation helpers (strftime returns a string, not a datetime)
_STRFTIME = {
    "day":   "%Y-%m-%d",
    "week":  "%Y-%W",
    "month": "%Y-%m",
}


def _trunc(period: str, col):
    return func.strftime(_STRFTIME[period], col)


@router.get("/dashboard")
async def dashboard(db: AsyncSession = Depends(get_db), _=Depends(get_current_staff)):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    thirty_ago  = now - timedelta(days=30)
    seven_ago   = now - timedelta(days=7)

    # Today sales
    today_r = await db.execute(
        select(func.sum(Invoice.grand_total), func.count(Invoice.id)).where(
            Invoice.created_at >= today_start,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
    )
    today_total, today_count = today_r.one()

    # Month sales
    month_r = await db.execute(
        select(func.sum(Invoice.grand_total), func.count(Invoice.id)).where(
            Invoice.created_at >= month_start,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
    )
    month_total, month_count = month_r.one()

    # Low stock count
    items_r = await db.execute(select(Item).where(Item.is_active == True))
    items = items_r.scalars().all()
    low_stock_count = 0
    for item in items:
        stock_r = await db.execute(select(Stock).where(Stock.item_id == item.id))
        stock = stock_r.scalar_one_or_none()
        if stock and stock.qty_on_hand <= item.reorder_level:
            low_stock_count += 1

    # Pending udhaar
    udhaar_r = await db.execute(
        select(func.sum(Udhaar.amount_due)).where(Udhaar.status != UdhaarStatus.SETTLED)
    )
    pending_udhaar = udhaar_r.scalar() or 0

    # Top items last 30 days
    top_items_r = await db.execute(
        select(
            InvoiceItem.item_id,
            InvoiceItem.item_name,
            func.sum(InvoiceItem.qty).label("qty_sold"),
            func.sum(InvoiceItem.line_total).label("revenue"),
        )
        .join(Invoice, Invoice.id == InvoiceItem.invoice_id)
        .where(
            Invoice.created_at >= thirty_ago,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
        .group_by(InvoiceItem.item_id, InvoiceItem.item_name)
        .order_by(func.sum(InvoiceItem.line_total).desc())
        .limit(5)
    )
    top_items = [
        {"item_id": r.item_id, "name": r.item_name,
         "qty_sold": float(r.qty_sold or 0), "revenue": float(r.revenue or 0)}
        for r in top_items_r
    ]

    # Payment mode breakdown last 7 days
    payment_r = await db.execute(
        select(Payment.mode, func.sum(Payment.amount).label("total"))
        .join(Invoice, Invoice.id == Payment.invoice_id)
        .where(Invoice.created_at >= seven_ago, Invoice.status != InvoiceStatus.CANCELLED)
        .group_by(Payment.mode)
    )
    payment_modes = [{"mode": r.mode, "total": float(r.total or 0)} for r in payment_r]

    # 30-day daily sales trend (SQLite: strftime returns string)
    trend_r = await db.execute(
        select(
            _trunc("day", Invoice.created_at).label("day"),
            func.sum(Invoice.grand_total).label("revenue"),
        )
        .where(
            Invoice.created_at >= thirty_ago,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
        .group_by(_trunc("day", Invoice.created_at))
        .order_by(_trunc("day", Invoice.created_at))
    )
    trend = [{"date": r.day, "revenue": float(r.revenue or 0)} for r in trend_r]

    return {
        "today_sales":    float(today_total or 0),
        "today_count":    today_count or 0,
        "month_sales":    float(month_total or 0),
        "month_count":    month_count or 0,
        "low_stock_count": low_stock_count,
        "pending_udhaar": float(pending_udhaar),
        "top_items":      top_items,
        "payment_modes":  payment_modes,
        "sales_trend":    trend,
    }


@router.get("/sales")
async def sales_report(
    from_date: Optional[datetime] = Query(None, alias="from"),
    to_date: Optional[datetime] = Query(None, alias="to"),
    group_by: str = Query("day", pattern="^(day|week|month)$"),
    staff_id: Optional[int] = None,
    customer_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    now = datetime.now(timezone.utc)
    from_date = from_date or (now - timedelta(days=30))
    to_date   = to_date   or now

    trunc_expr = _trunc(group_by, Invoice.created_at)

    q = (
        select(
            trunc_expr.label("period"),
            func.sum(Invoice.grand_total).label("revenue"),
            func.sum(Invoice.total_tax).label("tax"),
            func.count(Invoice.id).label("count"),
        )
        .where(
            Invoice.created_at >= from_date,
            Invoice.created_at <= to_date,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
    )
    if staff_id:
        q = q.where(Invoice.staff_id == staff_id)
    if customer_id:
        q = q.where(Invoice.customer_id == customer_id)
    q = q.group_by(trunc_expr).order_by(trunc_expr)

    result = await db.execute(q)
    rows = result.all()

    total_r = await db.execute(
        select(
            func.sum(Invoice.grand_total),
            func.sum(Invoice.total_tax),
            func.count(Invoice.id),
            func.avg(Invoice.grand_total),
        ).where(
            Invoice.created_at >= from_date,
            Invoice.created_at <= to_date,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
    )
    totals = total_r.one()

    return {
        "data": [
            {"period": r.period, "revenue": float(r.revenue or 0),
             "tax": float(r.tax or 0), "count": r.count}
            for r in rows
        ],
        "summary": {
            "total_revenue":    float(totals[0] or 0),
            "total_tax":        float(totals[1] or 0),
            "invoice_count":    totals[2] or 0,
            "avg_invoice_value": float(totals[3] or 0),
        },
    }


@router.get("/gst")
async def gst_report(
    month: str = Query(..., pattern=r"^\d{4}-\d{2}$"),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    year, mon = int(month.split("-")[0]), int(month.split("-")[1])
    from_date = datetime(year, mon, 1, tzinfo=timezone.utc)
    to_date   = datetime(year + (mon == 12), (mon % 12) + 1, 1, tzinfo=timezone.utc)

    result = await db.execute(
        select(
            InvoiceItem.hsn_code,
            InvoiceItem.tax_slab,
            func.sum(InvoiceItem.line_total - InvoiceItem.tax_amt).label("taxable"),
            func.sum(Invoice.cgst).label("cgst"),
            func.sum(Invoice.sgst).label("sgst"),
            func.sum(Invoice.igst).label("igst"),
            func.sum(InvoiceItem.tax_amt).label("total_tax"),
        )
        .join(Invoice, Invoice.id == InvoiceItem.invoice_id)
        .where(
            Invoice.created_at >= from_date,
            Invoice.created_at < to_date,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
        .group_by(InvoiceItem.hsn_code, InvoiceItem.tax_slab)
        .order_by(InvoiceItem.hsn_code)
    )
    rows = result.all()

    return {
        "month": month,
        "data": [
            {
                "hsn_code":     r.hsn_code or "N/A",
                "tax_slab":     r.tax_slab,
                "taxable_value": float(r.taxable or 0),
                "cgst":         float(r.cgst or 0),
                "sgst":         float(r.sgst or 0),
                "igst":         float(r.igst or 0),
                "total_tax":    float(r.total_tax or 0),
            }
            for r in rows
        ],
        "totals": {
            "cgst": float(sum(r.cgst or 0 for r in rows)),
            "sgst": float(sum(r.sgst or 0 for r in rows)),
            "igst": float(sum(r.igst or 0 for r in rows)),
        },
    }


@router.get("/profit-loss")
async def profit_loss(
    from_date: Optional[datetime] = Query(None, alias="from"),
    to_date: Optional[datetime] = Query(None, alias="to"),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    now = datetime.now(timezone.utc)
    from_date = from_date or now.replace(day=1)
    to_date   = to_date   or now

    result = await db.execute(
        select(
            func.sum(Invoice.grand_total).label("revenue"),
            func.sum(Invoice.total_tax).label("total_tax"),
            func.sum(Invoice.discount_amt).label("discounts"),
        ).where(
            Invoice.created_at >= from_date,
            Invoice.created_at <= to_date,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
    )
    totals = result.one()

    cogs_r = await db.execute(
        select(func.sum(InvoiceItem.qty * Item.cost_price))
        .join(Invoice, Invoice.id == InvoiceItem.invoice_id)
        .join(Item, Item.id == InvoiceItem.item_id)
        .where(
            Invoice.created_at >= from_date,
            Invoice.created_at <= to_date,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
    )
    cogs = cogs_r.scalar() or 0

    revenue  = float(totals.revenue or 0)
    tax      = float(totals.total_tax or 0)
    discounts = float(totals.discounts or 0)

    return {
        "revenue":              revenue,
        "cogs":                 float(cogs),
        "gross_profit":         revenue - float(cogs) - tax,
        "total_tax_collected":  tax,
        "discount_given":       discounts,
    }


@router.get("/stock")
async def stock_report(
    status_filter: Optional[str] = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    items_r = await db.execute(select(Item).where(Item.is_active == True).order_by(Item.name))
    items = items_r.scalars().all()
    out = []
    for item in items:
        stock_r = await db.execute(select(Stock).where(Stock.item_id == item.id))
        stock = stock_r.scalar_one_or_none()
        qty = float(stock.qty_on_hand) if stock else 0
        if qty <= 0:
            s = "OUT"
        elif qty <= item.reorder_level:
            s = "LOW"
        else:
            s = "OK"
        if status_filter and s != status_filter.upper():
            continue
        out.append({
            "id": item.id, "sku": item.sku, "name": item.name,
            "qty_on_hand": qty, "reorder_level": item.reorder_level,
            "status": s, "value": qty * float(item.cost_price),
            "unit": item.unit,
        })
    return out


@router.get("/items")
async def items_report(
    from_date: Optional[datetime] = Query(None, alias="from"),
    to_date: Optional[datetime] = Query(None, alias="to"),
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    now = datetime.now(timezone.utc)
    from_date = from_date or (now - timedelta(days=30))
    to_date   = to_date   or now

    result = await db.execute(
        select(
            InvoiceItem.item_id, InvoiceItem.item_name,
            func.sum(InvoiceItem.qty).label("qty_sold"),
            func.sum(InvoiceItem.line_total).label("revenue"),
        )
        .join(Invoice, Invoice.id == InvoiceItem.invoice_id)
        .where(
            Invoice.created_at >= from_date,
            Invoice.created_at <= to_date,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
        )
        .group_by(InvoiceItem.item_id, InvoiceItem.item_name)
        .order_by(func.sum(InvoiceItem.line_total).desc())
        .limit(limit)
    )
    return [
        {"item_id": r.item_id, "name": r.item_name,
         "qty_sold": float(r.qty_sold or 0), "revenue": float(r.revenue or 0)}
        for r in result.all()
    ]


@router.get("/customers")
async def customers_report(
    from_date: Optional[datetime] = Query(None, alias="from"),
    to_date: Optional[datetime] = Query(None, alias="to"),
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_staff),
):
    now = datetime.now(timezone.utc)
    from_date = from_date or (now - timedelta(days=30))
    to_date   = to_date   or now

    result = await db.execute(
        select(
            Invoice.customer_id,
            Customer.name,
            func.count(Invoice.id).label("invoice_count"),
            func.sum(Invoice.grand_total).label("total_spend"),
        )
        .join(Customer, Customer.id == Invoice.customer_id)
        .where(
            Invoice.created_at >= from_date,
            Invoice.created_at <= to_date,
            Invoice.type == InvoiceType.SALE,
            Invoice.status != InvoiceStatus.CANCELLED,
            Invoice.customer_id != None,
        )
        .group_by(Invoice.customer_id, Customer.name)
        .order_by(func.sum(Invoice.grand_total).desc())
        .limit(limit)
    )
    return [
        {"customer_id": r.customer_id, "name": r.name,
         "invoice_count": r.invoice_count, "total_spend": float(r.total_spend or 0)}
        for r in result.all()
    ]
