import asyncio
from datetime import datetime, timezone
from app.tasks.celery_app import celery_app


def run_async(coro):
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(coro)
    finally:
        loop.close()


@celery_app.task(name="app.tasks.celery_tasks.generate_invoice_pdf_task")
def generate_invoice_pdf_task(invoice_id: int):
    async def _run():
        from app.database import AsyncSessionLocal
        from app.utils.pdf_generator import generate_invoice_pdf
        from app.models.billing import Invoice
        from sqlalchemy import select
        import os, aiofiles
        from app.config import settings

        async with AsyncSessionLocal() as db:
            pdf_bytes = await generate_invoice_pdf(invoice_id, db)
            path = os.path.join(settings.MEDIA_DIR, "invoices", f"INV-{invoice_id}.pdf")
            os.makedirs(os.path.dirname(path), exist_ok=True)
            async with aiofiles.open(path, "wb") as f:
                await f.write(pdf_bytes)
            inv_r = await db.execute(select(Invoice).where(Invoice.id == invoice_id))
            inv = inv_r.scalar_one_or_none()
            if inv:
                inv.pdf_url = f"/media/invoices/INV-{invoice_id}.pdf"
                await db.commit()

    run_async(_run())


@celery_app.task(name="app.tasks.celery_tasks.send_udhaar_reminder_task")
def send_udhaar_reminder_task(udhaar_id: int):
    async def _run():
        from app.database import AsyncSessionLocal
        from app.models.billing import Udhaar
        from app.models.customers import Customer
        from sqlalchemy import select
        from datetime import datetime, timezone

        async with AsyncSessionLocal() as db:
            u_r = await db.execute(select(Udhaar).where(Udhaar.id == udhaar_id))
            udhaar = u_r.scalar_one_or_none()
            if not udhaar:
                return
            c_r = await db.execute(select(Customer).where(Customer.id == udhaar.customer_id))
            customer = c_r.scalar_one_or_none()
            if customer:
                # Twilio WhatsApp integration would go here
                udhaar.reminder_sent_at = datetime.now(timezone.utc)
                await db.commit()

    run_async(_run())


@celery_app.task(name="app.tasks.celery_tasks.daily_sales_summary_task")
def daily_sales_summary_task():
    """Send daily sales email to admins."""
    async def _run():
        from app.database import AsyncSessionLocal
        from app.models.billing import Invoice, InvoiceType, InvoiceStatus
        from app.models.staff import Staff, StaffRole
        from sqlalchemy import select, func
        from datetime import datetime, timezone

        async with AsyncSessionLocal() as db:
            now = datetime.now(timezone.utc)
            today = now.replace(hour=0, minute=0, second=0, microsecond=0)
            r = await db.execute(
                select(func.sum(Invoice.grand_total), func.count(Invoice.id))
                .where(Invoice.created_at >= today, Invoice.type == InvoiceType.SALE,
                       Invoice.status != InvoiceStatus.CANCELLED)
            )
            total, count = r.one()
            # Email would be sent here via SMTP
            print(f"Daily summary: {count} invoices, total ₹{total or 0:.2f}")

    run_async(_run())


@celery_app.task(name="app.tasks.celery_tasks.low_stock_alert_task")
def low_stock_alert_task():
    async def _run():
        from app.database import AsyncSessionLocal
        from app.models.inventory import Item, Stock
        from sqlalchemy import select

        async with AsyncSessionLocal() as db:
            items_r = await db.execute(select(Item).where(Item.is_active == True))
            items = items_r.scalars().all()
            low = []
            for item in items:
                s_r = await db.execute(select(Stock).where(Stock.item_id == item.id))
                s = s_r.scalar_one_or_none()
                if s and s.qty_on_hand <= item.reorder_level:
                    low.append(f"{item.name} (SKU: {item.sku}) - {s.qty_on_hand} remaining")
            if low:
                print(f"Low stock alert: {len(low)} items\n" + "\n".join(low))

    run_async(_run())


@celery_app.task(name="app.tasks.celery_tasks.auto_close_shift_task")
def auto_close_shift_task():
    async def _run():
        from app.database import AsyncSessionLocal
        from app.models.staff import ShiftSession
        from sqlalchemy import select
        from datetime import datetime, timezone

        async with AsyncSessionLocal() as db:
            r = await db.execute(select(ShiftSession).where(ShiftSession.logout_at == None))
            sessions = r.scalars().all()
            for s in sessions:
                s.logout_at = datetime.now(timezone.utc)
            if sessions:
                await db.commit()
                print(f"Auto-closed {len(sessions)} open sessions")

    run_async(_run())
