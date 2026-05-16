"""Seed initial data: admin staff + default settings + rich sample data."""
import asyncio
from decimal import Decimal
from datetime import datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import AsyncSessionLocal, engine
from app.models import *
from app.models.staff import StaffRole
from app.models.settings import Setting
from app.models.inventory import Item, ItemCategory, ItemUnit, ItemVariant, Stock, StockAdjustment, AdjustmentReason
from app.models.customers import Customer, LoyaltyTransaction, LoyaltyType
from app.models.procurement import Supplier, PurchaseOrder, PurchaseOrderItem, POStatus
from app.models.billing import Invoice, InvoiceItem, Payment, Udhaar, InvoiceType, InvoiceStatus, PaymentMode, UdhaarStatus
from app.database import Base
from app.services.auth_service import get_pin_hash, get_password_hash


def now_offset(days=0, hours=0):
    return datetime.now(timezone.utc) - timedelta(days=days, hours=hours)


DEFAULT_SETTINGS = {
    "shop_name": "Ramraj Textiles",
    "shop_address": "Plot No. 12, Gandhi Nagar Market, Sector 5, Bhiwandi, Maharashtra - 421302",
    "shop_phone": "+91 98765 43210",
    "shop_gstin": "27AABCU9603R1ZX",
    "shop_cin": "U52190MH2007PLC173629",
    "shop_email": "ramrajtextiles@gmail.com",
    "shop_state": "Maharashtra",
    "currency_symbol": "₹",
    "invoice_prefix": "RRT",
    "invoice_next_number": "13",
    "loyalty_rate": "1",
    "udhaar_due_days": "30",
    "receipt_footer": "Thank you for shopping with us!\n* Exchange applicable within 7 days (Clothes & Shoes only).\n* Items must be unused with all tags intact.\n* Credit notes valid for 6 months from date of issue.",
    "low_stock_alert_enabled": "true",
    "terms_and_conditions": (
        "* Applicable taxes extra.\n"
        "* Exchange applicable within 7 days (Only on Clothes and Shoes).\n"
        "* Exchanged items must be unused, in original packing with all tags intact.\n"
        "* Products under any offer are not applicable for exchange.\n"
        "* Credit notes are valid for 6 months from the date of issue.\n"
        "* Exchange applicable only if contact details are given at the time of billing."
    ),
}

# ── Items ──────────────────────────────────────────────────────────────────

ITEMS = [
    # (sku, barcode, name, category, brand, hsn, unit, cost, selling, mrp, tax_slab, reorder)
    ("RRT-G001", "8901030500001", "Men's Cotton Kurta - White",     ItemCategory.GARMENT,   "Ramraj Cotton",  "61051000", ItemUnit.PIECE, 280, 450, 499,  5,  20),
    ("RRT-G002", "8901030500002", "Men's Cotton Dhoti - Premium",   ItemCategory.GARMENT,   "Ramraj Cotton",  "62092000", ItemUnit.PIECE, 190, 320, 349,  5,  15),
    ("RRT-G003", "8901030500003", "Men's Veshti - Kora",            ItemCategory.GARMENT,   "Ramraj Cotton",  "62092000", ItemUnit.PIECE, 250, 399, 449,  5,  12),
    ("RRT-G004", "8901030500004", "Ladies Saree - Kanjivaram Silk", ItemCategory.GARMENT,   "Kumbakonam",     "50072000", ItemUnit.PIECE, 1800, 2999, 3499, 5, 8),
    ("RRT-G005", "8901030500005", "Ladies Cotton Saree - Tant",     ItemCategory.GARMENT,   "Bengal Weavers", "52089900", ItemUnit.PIECE, 550, 899,  999,  5,  10),
    ("RRT-G006", "8901030500006", "Men's Formal Shirt - Blue",      ItemCategory.GARMENT,   "Arrow",          "62052000", ItemUnit.PIECE, 450, 749,  849,  12, 15),
    ("RRT-G007", "8901030500007", "Men's Formal Trouser - Black",   ItemCategory.GARMENT,   "Raymond",        "62034200", ItemUnit.PIECE, 650, 1099, 1299, 12, 12),
    ("RRT-G008", "8901030500008", "Boy's School Uniform Shirt",     ItemCategory.GARMENT,   "Liberty",        "61051000", ItemUnit.PIECE, 180, 299,  349,  5,  20),
    ("RRT-G009", "8901030500009", "Girl's School Uniform Frock",    ItemCategory.GARMENT,   "Liberty",        "61044200", ItemUnit.PIECE, 200, 349,  399,  5,  20),
    ("RRT-G010", "8901030500010", "Men's T-Shirt - Polo",           ItemCategory.GARMENT,   "Jockey",         "61091000", ItemUnit.PIECE, 280, 499,  599,  12, 15),
    ("RRT-F001", "8901030600001", "Cotton Poplin Fabric - White",   ItemCategory.FABRIC,    None,             "52081100", ItemUnit.METRE, 55,  90,   110,  5,  50),
    ("RRT-F002", "8901030600002", "Silk Fabric - Golden",           ItemCategory.FABRIC,    None,             "50072000", ItemUnit.METRE, 280, 499,  599,  5,  20),
    ("RRT-F003", "8901030600003", "Linen Fabric - Beige",           ItemCategory.FABRIC,    None,             "53091900", ItemUnit.METRE, 120, 199,  249,  5,  30),
    ("RRT-F004", "8901030600004", "Chiffon Fabric - Pink",          ItemCategory.FABRIC,    None,             "54075200", ItemUnit.METRE, 95,  160,  199,  5,  25),
    ("RRT-F005", "8901030600005", "Denim Fabric - Blue",            ItemCategory.FABRIC,    None,             "52113200", ItemUnit.METRE, 150, 249,  299,  12, 20),
    ("RRT-A001", "8901030700001", "Saree Fall & Pico Tape",         ItemCategory.ACCESSORY, None,             "56090000", ItemUnit.PIECE, 15,  35,   45,   5,  50),
    ("RRT-A002", "8901030700002", "Matching Thread Set",            ItemCategory.ACCESSORY, "Coats",          "54011000", ItemUnit.PIECE, 20,  45,   55,   5,  40),
    ("RRT-A003", "8901030700003", "Blouse Buttons - Gold (12 pcs)", ItemCategory.ACCESSORY, None,             "96062200", ItemUnit.PIECE, 30,  65,   75,   18, 30),
    ("RRT-A004", "8901030700004", "Zip Fasteners - 9 inch",         ItemCategory.ACCESSORY, "YKK",            "96072000", ItemUnit.PIECE, 12,  30,   35,   18, 60),
    ("RRT-A005", "8901030700005", "Velvet Ribbon - 1 inch",         ItemCategory.ACCESSORY, None,             "58063200", ItemUnit.METRE, 18,  40,   50,   12, 40),
]

STOCK_QTY = {
    "RRT-G001": 45,  "RRT-G002": 32,  "RRT-G003": 28,  "RRT-G004": 12,
    "RRT-G005": 18,  "RRT-G006": 8,   "RRT-G007": 14,  "RRT-G008": 55,
    "RRT-G009": 48,  "RRT-G010": 22,  "RRT-F001": 200, "RRT-F002": 60,
    "RRT-F003": 80,  "RRT-F004": 70,  "RRT-F005": 50,  "RRT-A001": 120,
    "RRT-A002": 95,  "RRT-A003": 80,  "RRT-A004": 150, "RRT-A005": 200,
}

# ── Customers ──────────────────────────────────────────────────────────────

CUSTOMERS = [
    # (name, phone, address, city, gstin, credit_limit, loyalty_points, total_purchases, visit_count)
    ("Nishant Agarwal",   "9916497693", "Flat 4B, Sunrise Apartments, MG Road",    "Bhiwandi",   None,               5000,  85,  8450,  6),
    ("Priya Sharma",      "9876543201", "12, Shivaji Colony, Sector 3",             "Thane",      None,               3000,  120, 12300, 9),
    ("Ramesh Patel",      "9765432109", "45, Gandhi Nagar, Near Post Office",       "Bhiwandi",   "27AAPFP1234A1Z5",  10000, 45,  4500,  3),
    ("Sunita Devi",       "9654321098", "78, Laxmi Nagar, Opp. Temple",             "Kalyan",     None,               2000,  60,  6000,  4),
    ("Mohammed Shaikh",   "9543210987", "Plot 22, Adarsh Colony, Ward 7",           "Bhiwandi",   "27AABMS9876B2Z3",  15000, 200, 21500, 14),
    ("Kavitha Reddy",     "9432109876", "B-12, Lotus Heights, Sector 8",            "Navi Mumbai",None,               5000,  35,  3500,  2),
]

# ── Suppliers ──────────────────────────────────────────────────────────────

SUPPLIERS = [
    # (name, phone, gstin, address, city)
    ("Coimbatore Cotton Mills",  "4224220001", "33AABCC1234D1Z6", "143, Avinashi Road, Peelamedu",     "Coimbatore"),
    ("Mumbai Silk House",        "2226340002", "27AABMS5678E1Z2", "Shop 45, Mangaldas Market, Kalbadevi","Mumbai"),
    ("Surat Fabric Mart",        "2616700003", "24AABSF9012F1Z8", "G-12, Diamond Textile Market",      "Surat"),
    ("Panipat Weavers Co.",      "1800110004", "06AABPW3456G1Z4", "Near Railway Station, Sector 11",   "Panipat"),
]

# ── Variants for G006 (shirt by size) ──────────────────────────────────────

SHIRT_VARIANTS = [
    ("S",  None, 440, 739),
    ("M",  None, 450, 749),
    ("L",  None, 450, 749),
    ("XL", None, 465, 769),
    ("XXL",None, 480, 799),
]


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # ── Staff ──────────────────────────────────────────────────────────
        existing = await db.execute(select(Staff).where(Staff.username == "admin"))
        if not existing.scalar_one_or_none():
            admin = Staff(
                username="admin",
                email="admin@ramrajtextiles.com",
                first_name="Admin",
                last_name="User",
                role=StaffRole.ADMIN,
                pin_hash=get_pin_hash("1234"),
                password_hash=get_password_hash("admin123"),
                is_superuser=True,
            )
            db.add(admin)
            manager = Staff(
                username="manager",
                first_name="Suresh",
                last_name="Krishnamurthy",
                role=StaffRole.MANAGER,
                pin_hash=get_pin_hash("5678"),
            )
            db.add(manager)
            cashier = Staff(
                username="cashier",
                first_name="Divya",
                last_name="Menon",
                role=StaffRole.CASHIER,
                pin_hash=get_pin_hash("0000"),
            )
            db.add(cashier)

        # ── Settings ──────────────────────────────────────────────────────
        for key, value in DEFAULT_SETTINGS.items():
            s_r = await db.execute(select(Setting).where(Setting.key == key))
            existing_setting = s_r.scalar_one_or_none()
            if existing_setting:
                existing_setting.value = value
            else:
                db.add(Setting(key=key, value=value))

        await db.commit()

        # ── Fetch admin staff id ───────────────────────────────────────────
        staff_r = await db.execute(select(Staff).where(Staff.username == "admin"))
        admin_staff = staff_r.scalar_one()

        # ── Items & Stock ─────────────────────────────────────────────────
        item_map = {}
        for (sku, barcode, name, category, brand, hsn, unit,
             cost, selling, mrp, tax_slab, reorder) in ITEMS:
            existing_item = await db.execute(select(Item).where(Item.sku == sku))
            item = existing_item.scalar_one_or_none()
            if not item:
                item = Item(
                    sku=sku, barcode=barcode, name=name, category=category,
                    brand=brand, hsn_code=hsn, unit=unit,
                    cost_price=Decimal(str(cost)),
                    selling_price=Decimal(str(selling)),
                    mrp=Decimal(str(mrp)),
                    tax_slab=tax_slab,
                    reorder_level=reorder,
                    has_variants=(sku == "RRT-G006"),
                )
                db.add(item)
                await db.flush()

                # Stock record for items without variants
                if sku != "RRT-G006":
                    qty = Decimal(str(STOCK_QTY.get(sku, 20)))
                    stock = Stock(item_id=item.id, qty_on_hand=qty)
                    db.add(stock)

            item_map[sku] = item

        await db.flush()

        # Shirt variants + variant stock
        shirt = item_map.get("RRT-G006")
        if shirt:
            existing_variants = await db.execute(
                select(ItemVariant).where(ItemVariant.item_id == shirt.id)
            )
            if not existing_variants.scalars().all():
                variant_qtys = [10, 15, 12, 8, 5]
                for (size, color, cost, selling), qty in zip(SHIRT_VARIANTS, variant_qtys):
                    v = ItemVariant(
                        item_id=shirt.id, size=size, color=color,
                        cost_price=Decimal(str(cost)),
                        selling_price=Decimal(str(selling)),
                    )
                    db.add(v)
                    await db.flush()
                    db.add(Stock(variant_id=v.id, qty_on_hand=Decimal(str(qty))))

        await db.commit()

        # ── Customers ─────────────────────────────────────────────────────
        customer_objs = []
        for (name, phone, address, city, gstin, credit_limit,
             loyalty_points, total_purchases, visit_count) in CUSTOMERS:
            existing_c = await db.execute(
                select(Customer).where(Customer.phone == phone)
            )
            cust = existing_c.scalar_one_or_none()
            if not cust:
                cust = Customer(
                    name=name, phone=phone, address=address, city=city,
                    gstin=gstin,
                    credit_limit=Decimal(str(credit_limit)),
                    credit_balance=Decimal("0"),
                    loyalty_points=loyalty_points,
                    total_purchases=Decimal(str(total_purchases)),
                    visit_count=visit_count,
                    last_visit_at=now_offset(days=2),
                )
                db.add(cust)
            customer_objs.append(cust)

        await db.commit()
        for c in customer_objs:
            await db.refresh(c)

        # ── Suppliers ────────────────────────────────────────────────────
        supplier_objs = []
        for (name, phone, gstin, address, city) in SUPPLIERS:
            existing_s = await db.execute(
                select(Supplier).where(Supplier.name == name)
            )
            supp = existing_s.scalar_one_or_none()
            if not supp:
                supp = Supplier(name=name, phone=phone, gstin=gstin,
                                address=address, city=city,
                                balance=Decimal("0"))
                db.add(supp)
            supplier_objs.append(supp)

        await db.commit()
        for s in supplier_objs:
            await db.refresh(s)

        # ── Purchase Orders ───────────────────────────────────────────────
        po_r = await db.execute(select(PurchaseOrder).where(PurchaseOrder.po_number == "PO-00001"))
        if not po_r.scalar_one_or_none():
            po1 = PurchaseOrder(
                po_number="PO-00001",
                supplier_id=supplier_objs[0].id,
                staff_id=admin_staff.id,
                status=POStatus.RECEIVED,
                total_amount=Decimal("28500.00"),
                notes="Monthly cotton garments restock",
                ordered_at=now_offset(days=15),
                expected_at=now_offset(days=10),
                received_at=now_offset(days=9),
            )
            db.add(po1)
            await db.flush()
            items_for_po1 = [
                (item_map["RRT-G001"], 50, 280),
                (item_map["RRT-G002"], 40, 190),
                (item_map["RRT-G003"], 30, 250),
                (item_map["RRT-G008"], 60, 180),
            ]
            for item, qty, cost in items_for_po1:
                db.add(PurchaseOrderItem(
                    po_id=po1.id, item_id=item.id,
                    qty_ordered=Decimal(str(qty)),
                    qty_received=Decimal(str(qty)),
                    cost_price=Decimal(str(cost)),
                ))

            po2 = PurchaseOrder(
                po_number="PO-00002",
                supplier_id=supplier_objs[1].id,
                staff_id=admin_staff.id,
                status=POStatus.RECEIVED,
                total_amount=Decimal("42000.00"),
                notes="Silk saree collection for wedding season",
                ordered_at=now_offset(days=20),
                expected_at=now_offset(days=14),
                received_at=now_offset(days=13),
            )
            db.add(po2)
            await db.flush()
            db.add(PurchaseOrderItem(
                po_id=po2.id, item_id=item_map["RRT-G004"].id,
                qty_ordered=Decimal("20"), qty_received=Decimal("20"),
                cost_price=Decimal("1800"),
            ))
            db.add(PurchaseOrderItem(
                po_id=po2.id, item_id=item_map["RRT-G005"].id,
                qty_ordered=Decimal("25"), qty_received=Decimal("25"),
                cost_price=Decimal("550"),
            ))

            po3 = PurchaseOrder(
                po_number="PO-00003",
                supplier_id=supplier_objs[2].id,
                staff_id=admin_staff.id,
                status=POStatus.SENT,
                total_amount=Decimal("18750.00"),
                notes="Fabric roll order - chiffon & denim",
                ordered_at=now_offset(days=3),
                expected_at=now_offset(days=-5),
            )
            db.add(po3)
            await db.flush()
            db.add(PurchaseOrderItem(
                po_id=po3.id, item_id=item_map["RRT-F004"].id,
                qty_ordered=Decimal("100"), qty_received=Decimal("0"),
                cost_price=Decimal("95"),
            ))
            db.add(PurchaseOrderItem(
                po_id=po3.id, item_id=item_map["RRT-F005"].id,
                qty_ordered=Decimal("75"), qty_received=Decimal("0"),
                cost_price=Decimal("150"),
            ))

            po4 = PurchaseOrder(
                po_number="PO-00004",
                supplier_id=supplier_objs[3].id,
                staff_id=admin_staff.id,
                status=POStatus.DRAFT,
                total_amount=Decimal("9600.00"),
                notes="Accessories reorder",
            )
            db.add(po4)
            await db.flush()
            db.add(PurchaseOrderItem(
                po_id=po4.id, item_id=item_map["RRT-A001"].id,
                qty_ordered=Decimal("200"), qty_received=Decimal("0"),
                cost_price=Decimal("15"),
            ))
            db.add(PurchaseOrderItem(
                po_id=po4.id, item_id=item_map["RRT-A002"].id,
                qty_ordered=Decimal("200"), qty_received=Decimal("0"),
                cost_price=Decimal("20"),
            ))

        await db.commit()

        # ── Invoices ──────────────────────────────────────────────────────
        inv_r = await db.execute(select(Invoice).where(Invoice.invoice_no == "RRT-00001"))
        if inv_r.scalar_one_or_none():
            print("Seed complete (sample invoices already exist). Users: admin (PIN:1234) / manager (PIN:5678) / cashier (PIN:0000)")
            return

        def make_line(item, qty, discount_pct=0):
            price = float(item.selling_price)
            qty_d = Decimal(str(qty))
            disc_amt = price * float(qty) * discount_pct / 100
            taxable = price * float(qty) - disc_amt
            tax = taxable * item.tax_slab / 100
            total = taxable + tax
            return dict(
                item_id=item.id, item_name=item.name, hsn_code=item.hsn_code,
                qty=qty_d,
                unit_price=Decimal(str(price)),
                discount=Decimal(str(discount_pct)),
                tax_slab=item.tax_slab,
                tax_amt=Decimal(str(round(tax, 2))),
                line_total=Decimal(str(round(total, 2))),
                taxable=Decimal(str(round(taxable, 2))),
            )

        def make_invoice(inv_no, customer_id, staff_id, lines, payments_data,
                         inv_type=InvoiceType.SALE, days_ago=0, hours_ago=0, notes=None):
            subtotal = sum(l["qty"] * l["unit_price"] for l in lines)
            disc_amt = sum(l["qty"] * l["unit_price"] * l["discount"] / 100 for l in lines)
            taxable_amt = subtotal - disc_amt
            total_tax = sum(l["tax_amt"] for l in lines)
            grand_total = taxable_amt + total_tax
            # round off
            rounded = round(float(grand_total))
            round_off = Decimal(str(rounded)) - grand_total
            grand_total_final = grand_total + round_off

            # CGST / SGST split (intra-state)
            cgst = total_tax / 2
            sgst = total_tax / 2

            amount_paid = sum(Decimal(str(p["amount"])) for p in payments_data)
            amount_due = grand_total_final - amount_paid
            if amount_due < Decimal("0.01"):
                status = InvoiceStatus.PAID
                amount_due = Decimal("0")
            else:
                status = InvoiceStatus.PARTIAL

            inv = Invoice(
                invoice_no=inv_no,
                type=inv_type,
                customer_id=customer_id,
                staff_id=staff_id,
                subtotal=subtotal,
                discount_amt=disc_amt,
                taxable_amt=taxable_amt,
                cgst=round(cgst, 2),
                sgst=round(sgst, 2),
                igst=Decimal("0"),
                total_tax=round(total_tax, 2),
                grand_total=round(grand_total_final, 2),
                round_off=round(round_off, 2),
                amount_paid=round(amount_paid, 2),
                amount_due=round(amount_due, 2),
                status=status,
                notes=notes,
                created_at=now_offset(days=days_ago, hours=hours_ago),
            )
            return inv

        # Invoice 1 – Nishant Agarwal, CARD, 3 items
        c0 = customer_objs[0]  # Nishant
        c1 = customer_objs[1]  # Priya
        c2 = customer_objs[2]  # Ramesh
        c4 = customer_objs[4]  # Mohammed

        lines1 = [
            make_line(item_map["RRT-G001"], 1),            # Plain Brow → Kurta White
            make_line(item_map["RRT-A001"], 1),            # Saree Fall
            make_line(item_map["RRT-A003"], 1),            # Blouse Buttons
        ]
        inv1 = make_invoice(
            "RRT-00001", c0.id, admin_staff.id, lines1,
            [{"amount": 951, "mode": "CARD"}],
            days_ago=2, hours_ago=4,
        )
        db.add(inv1)
        await db.flush()
        for l in lines1:
            db.add(InvoiceItem(invoice_id=inv1.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv1.id, mode=PaymentMode.CARD, amount=Decimal("951"), reference="TXN8901234"))

        # Invoice 2 – Priya Sharma, 2 sarees, UPI
        lines2 = [
            make_line(item_map["RRT-G004"], 1),
            make_line(item_map["RRT-G005"], 2, discount_pct=5),
        ]
        inv2 = make_invoice(
            "RRT-00002", c1.id, admin_staff.id, lines2,
            [{"amount": 4800, "mode": "UPI"}],
            days_ago=5, hours_ago=2,
        )
        db.add(inv2)
        await db.flush()
        for l in lines2:
            db.add(InvoiceItem(invoice_id=inv2.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv2.id, mode=PaymentMode.UPI, amount=Decimal("4800"), reference="UPI2345678"))

        # Invoice 3 – Walk-in, cash, fabric
        lines3 = [
            make_line(item_map["RRT-F001"], 5),
            make_line(item_map["RRT-F003"], 3),
        ]
        inv3 = make_invoice(
            "RRT-00003", None, admin_staff.id, lines3,
            [{"amount": 1100, "mode": "CASH"}],
            days_ago=4,
        )
        db.add(inv3)
        await db.flush()
        for l in lines3:
            db.add(InvoiceItem(invoice_id=inv3.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv3.id, mode=PaymentMode.CASH, amount=Decimal("1100")))

        # Invoice 4 – Mohammed (bulk B2B), partial (udhaar)
        lines4 = [
            make_line(item_map["RRT-G006"], 5, discount_pct=10),
            make_line(item_map["RRT-G007"], 3, discount_pct=10),
            make_line(item_map["RRT-G010"], 4, discount_pct=5),
        ]
        inv4 = make_invoice(
            "RRT-00004", c4.id, admin_staff.id, lines4,
            [{"amount": 5000, "mode": "CASH"}],
            days_ago=10,
        )
        db.add(inv4)
        await db.flush()
        for l in lines4:
            db.add(InvoiceItem(invoice_id=inv4.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv4.id, mode=PaymentMode.CASH, amount=Decimal("5000")))
        # Udhaar for the balance
        udhaar4_due = inv4.amount_due
        if udhaar4_due > 0:
            udhaar4 = Udhaar(
                customer_id=c4.id, invoice_id=inv4.id,
                amount_original=udhaar4_due,
                amount_paid=Decimal("0"),
                amount_due=udhaar4_due,
                status=UdhaarStatus.PENDING,
                due_date=now_offset(days=-20),
            )
            db.add(udhaar4)
            c4.credit_balance = udhaar4_due

        # Invoice 5 – Priya, school uniforms, UPI
        lines5 = [
            make_line(item_map["RRT-G008"], 3),
            make_line(item_map["RRT-G009"], 2),
            make_line(item_map["RRT-A002"], 5),
        ]
        inv5 = make_invoice(
            "RRT-00005", c1.id, admin_staff.id, lines5,
            [{"amount": 2000, "mode": "UPI"}],
            days_ago=7, hours_ago=1,
        )
        db.add(inv5)
        await db.flush()
        for l in lines5:
            db.add(InvoiceItem(invoice_id=inv5.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv5.id, mode=PaymentMode.UPI, amount=Decimal("2000")))

        # Invoice 6 – Ramesh (B2B), formal wear, cheque
        lines6 = [
            make_line(item_map["RRT-G006"], 10, discount_pct=12),
            make_line(item_map["RRT-G007"], 8, discount_pct=12),
        ]
        inv6 = make_invoice(
            "RRT-00006", c2.id, admin_staff.id, lines6,
            [{"amount": 16000, "mode": "CHEQUE"}],
            days_ago=12, hours_ago=3,
        )
        db.add(inv6)
        await db.flush()
        for l in lines6:
            db.add(InvoiceItem(invoice_id=inv6.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv6.id, mode=PaymentMode.CHEQUE, amount=Decimal("16000"), reference="CHQ004561"))

        # Invoice 7 – Walk-in, accessories, cash
        lines7 = [
            make_line(item_map["RRT-A004"], 10),
            make_line(item_map["RRT-A005"], 5),
        ]
        inv7 = make_invoice(
            "RRT-00007", None, admin_staff.id, lines7,
            [{"amount": 600, "mode": "CASH"}],
            days_ago=1, hours_ago=5,
        )
        db.add(inv7)
        await db.flush()
        for l in lines7:
            db.add(InvoiceItem(invoice_id=inv7.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv7.id, mode=PaymentMode.CASH, amount=Decimal("600")))

        # Invoice 8 – Today's sale, Sunita, UPI + cash split
        c3 = customer_objs[3]  # Sunita
        lines8 = [
            make_line(item_map["RRT-G004"], 1, discount_pct=5),
            make_line(item_map["RRT-F002"], 2),
        ]
        total8_approx = Decimal("4500")
        inv8 = make_invoice(
            "RRT-00008", c3.id, admin_staff.id, lines8,
            [{"amount": 2000, "mode": "UPI"}, {"amount": 2500, "mode": "CASH"}],
            days_ago=0, hours_ago=2,
        )
        db.add(inv8)
        await db.flush()
        for l in lines8:
            db.add(InvoiceItem(invoice_id=inv8.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv8.id, mode=PaymentMode.UPI, amount=Decimal("2000"), reference="UPI9012345"))
        db.add(Payment(invoice_id=inv8.id, mode=PaymentMode.CASH, amount=Decimal("2500")))

        # Invoice 9 – Kavitha, linen fabric, card
        c5 = customer_objs[5]  # Kavitha
        lines9 = [
            make_line(item_map["RRT-F003"], 8),
            make_line(item_map["RRT-A001"], 2),
        ]
        inv9 = make_invoice(
            "RRT-00009", c5.id, admin_staff.id, lines9,
            [{"amount": 1700, "mode": "CARD"}],
            days_ago=3, hours_ago=6,
        )
        db.add(inv9)
        await db.flush()
        for l in lines9:
            db.add(InvoiceItem(invoice_id=inv9.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv9.id, mode=PaymentMode.CARD, amount=Decimal("1700"), reference="TXN1122334"))

        # Invoice 10 – Return invoice (linked to inv1)
        lines10 = [
            make_line(item_map["RRT-A003"], 1),
        ]
        inv10 = make_invoice(
            "RRT-00010", c0.id, admin_staff.id, lines10,
            [{"amount": -68, "mode": "CASH"}],
            inv_type=InvoiceType.RETURN,
            days_ago=1, hours_ago=7,
            notes="Customer returned buttons - size mismatch",
        )
        inv10.linked_invoice_id = inv1.id
        inv10.amount_paid = Decimal("0")
        inv10.amount_due = Decimal("0")
        inv10.status = InvoiceStatus.PAID
        db.add(inv10)
        await db.flush()
        for l in lines10:
            db.add(InvoiceItem(invoice_id=inv10.id, **{k: v for k, v in l.items() if k != "taxable"}))

        # Invoice 11 – Mohammed, another bulk order, partial udhaar
        lines11 = [
            make_line(item_map["RRT-G001"], 8),
            make_line(item_map["RRT-G002"], 5),
            make_line(item_map["RRT-G003"], 6),
        ]
        inv11 = make_invoice(
            "RRT-00011", c4.id, admin_staff.id, lines11,
            [{"amount": 3000, "mode": "CASH"}],
            days_ago=20,
        )
        db.add(inv11)
        await db.flush()
        for l in lines11:
            db.add(InvoiceItem(invoice_id=inv11.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv11.id, mode=PaymentMode.CASH, amount=Decimal("3000")))
        if inv11.amount_due > 0:
            udhaar11 = Udhaar(
                customer_id=c4.id, invoice_id=inv11.id,
                amount_original=inv11.amount_due,
                amount_paid=Decimal("0"),
                amount_due=inv11.amount_due,
                status=UdhaarStatus.PENDING,
                due_date=now_offset(days=-10),
            )
            db.add(udhaar11)
            c4.credit_balance = (c4.credit_balance or Decimal("0")) + inv11.amount_due

        # Invoice 12 – Walk-in, denim fabric
        lines12 = [
            make_line(item_map["RRT-F005"], 4),
            make_line(item_map["RRT-F004"], 3),
        ]
        inv12 = make_invoice(
            "RRT-00012", None, admin_staff.id, lines12,
            [{"amount": 1500, "mode": "UPI"}],
            days_ago=6, hours_ago=3,
        )
        db.add(inv12)
        await db.flush()
        for l in lines12:
            db.add(InvoiceItem(invoice_id=inv12.id, **{k: v for k, v in l.items() if k != "taxable"}))
        db.add(Payment(invoice_id=inv12.id, mode=PaymentMode.UPI, amount=Decimal("1500"), reference="UPI6677889"))

        # Loyalty transactions for repeat customers
        lt1 = LoyaltyTransaction(
            customer_id=c0.id, transaction_type=LoyaltyType.EARN,
            points=9, balance_after=85, notes="Purchase RRT-00001",
            created_at=now_offset(days=2),
        )
        lt2 = LoyaltyTransaction(
            customer_id=c1.id, transaction_type=LoyaltyType.EARN,
            points=48, balance_after=120, notes="Purchase RRT-00002",
            created_at=now_offset(days=5),
        )
        lt3 = LoyaltyTransaction(
            customer_id=c4.id, transaction_type=LoyaltyType.EARN,
            points=50, balance_after=200, notes="Bulk purchase RRT-00004",
            created_at=now_offset(days=10),
        )
        db.add_all([lt1, lt2, lt3])

        # Stock adjustment – damage write-off for 1 silk saree
        saree_stock_r = await db.execute(
            select(Stock).where(Stock.item_id == item_map["RRT-G004"].id)
        )
        saree_stock = saree_stock_r.scalar_one_or_none()
        if saree_stock:
            db.add(StockAdjustment(
                item_id=item_map["RRT-G004"].id,
                staff_id=admin_staff.id,
                qty_before=saree_stock.qty_on_hand,
                qty_delta=Decimal("-1"),
                qty_after=saree_stock.qty_on_hand - Decimal("1"),
                reason=AdjustmentReason.DAMAGE,
                notes="Transport damage – stain on border",
                created_at=now_offset(days=8),
            ))
            saree_stock.qty_on_hand -= Decimal("1")

        await db.commit()
        print(
            "Seed complete.\n"
            "  Staff logins  →  admin (PIN:1234) | manager (PIN:5678) | cashier (PIN:0000)\n"
            "  Items         →  20 (garments, fabrics, accessories)\n"
            "  Customers     →  6 (mix of walk-in profiles)\n"
            "  Suppliers     →  4\n"
            "  Purchase Orders → 4 (DRAFT / SENT / RECEIVED)\n"
            "  Invoices      →  12 (SALE×10 + RETURN×1 + PARTIAL×2 with udhaar)\n"
        )


if __name__ == "__main__":
    asyncio.run(seed())
