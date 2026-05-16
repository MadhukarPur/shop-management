"""Generate thermal-style receipt PDF matching the Firstcry cash-memo format."""
import io
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select


async def generate_invoice_pdf(invoice_id: int, db: AsyncSession) -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import (
        SimpleDocTemplate, Table, TableStyle, Paragraph,
        Spacer, HRFlowable, KeepTogether,
    )
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

    from app.models.billing import Invoice, InvoiceItem, Payment
    from app.models.customers import Customer
    from app.models.settings import Setting

    # ── Load data ─────────────────────────────────────────────────────────
    inv_r = await db.execute(select(Invoice).where(Invoice.id == invoice_id))
    invoice = inv_r.scalar_one_or_none()
    if not invoice:
        raise ValueError(f"Invoice {invoice_id} not found")

    items_r = await db.execute(
        select(InvoiceItem).where(InvoiceItem.invoice_id == invoice_id)
    )
    items = items_r.scalars().all()

    payments_r = await db.execute(
        select(Payment).where(Payment.invoice_id == invoice_id)
    )
    payments = payments_r.scalars().all()

    customer = None
    if invoice.customer_id:
        cust_r = await db.execute(
            select(Customer).where(Customer.id == invoice.customer_id)
        )
        customer = cust_r.scalar_one_or_none()

    settings_r = await db.execute(select(Setting))
    cfg = {s.key: s.value for s in settings_r.scalars()}

    shop_name    = cfg.get("shop_name", "My Shop")
    shop_address = cfg.get("shop_address", "")
    shop_phone   = cfg.get("shop_phone", "")
    shop_gstin   = cfg.get("shop_gstin", "")
    shop_cin     = cfg.get("shop_cin", "")
    shop_email   = cfg.get("shop_email", "")
    currency     = cfg.get("currency_symbol", "₹")
    footer_text  = cfg.get("receipt_footer", "Thank you for shopping with us!")
    terms_text   = cfg.get("terms_and_conditions", "")

    # ── Page setup – narrow receipt column centred on A4 ─────────────────
    receipt_w = 90 * mm
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        topMargin=10 * mm,
        bottomMargin=10 * mm,
        leftMargin=(A4[0] - receipt_w) / 2,
        rightMargin=(A4[0] - receipt_w) / 2,
    )

    # ── Styles ────────────────────────────────────────────────────────────
    BLACK = colors.black
    GRAY  = colors.HexColor("#555555")

    def style(name, size=8, bold=False, align=TA_CENTER, color=BLACK, leading=None):
        return ParagraphStyle(
            name,
            fontSize=size,
            fontName="Helvetica-Bold" if bold else "Helvetica",
            alignment=align,
            textColor=color,
            leading=leading or (size + 3),
            spaceAfter=0,
            spaceBefore=0,
        )

    s_title   = style("title",   size=14, bold=True)
    s_center  = style("center",  size=8)
    s_small   = style("small",   size=7, color=GRAY)
    s_bold_c  = style("bold_c",  size=9, bold=True)
    s_left    = style("left",    size=8, align=TA_LEFT)
    s_left_sm = style("leftsm",  size=7, align=TA_LEFT, color=GRAY)
    s_right   = style("right",   size=8, align=TA_RIGHT)
    s_bold_l  = style("bold_l",  size=9, bold=True, align=TA_LEFT)
    s_bold_r  = style("bold_r",  size=9, bold=True, align=TA_RIGHT)

    story = []

    def hr(thickness=0.5, space_before=2, space_after=2):
        story.append(Spacer(1, space_before * mm))
        story.append(HRFlowable(width="100%", thickness=thickness, color=BLACK))
        story.append(Spacer(1, space_after * mm))

    def sp(h=2):
        story.append(Spacer(1, h * mm))

    # ── Shop Header ───────────────────────────────────────────────────────
    story.append(Paragraph(shop_name, s_title))
    sp(1)

    if shop_address:
        story.append(Paragraph(shop_address, s_center))
    if shop_cin:
        story.append(Paragraph(f"CIN No - {shop_cin}", s_small))
    if shop_gstin:
        story.append(Paragraph(f"GSTIN:{shop_gstin}", s_small))
    if shop_phone:
        story.append(Paragraph(f"Contact no: {shop_phone}", s_small))
    if shop_email:
        story.append(Paragraph(f"Email-ID: {shop_email}", s_small))

    hr(thickness=1, space_before=3, space_after=2)

    # ── Bill Info ─────────────────────────────────────────────────────────
    payment_modes = ", ".join(p.mode for p in payments) if payments else "—"
    date_str = invoice.created_at.strftime("%d/%m/%Y") if invoice.created_at else ""
    time_str = invoice.created_at.strftime("%I:%M %p") if invoice.created_at else ""

    bill_rows = [
        [
            Paragraph(f"<b>Bill No.:</b>{invoice.invoice_no}", s_left),
            Paragraph("", s_left),
        ],
        [
            Paragraph(
                f"<b>Cust.Name</b> {customer.name if customer else 'Walk-in Customer'}",
                s_left,
            ),
            Paragraph("", s_left),
        ],
    ]
    if customer and customer.phone:
        bill_rows.append([
            Paragraph(f"<b>Mob:</b> {customer.phone}", s_left),
            Paragraph(f"<b>Date:</b> {date_str}", s_right),
        ])
    else:
        bill_rows.append([
            Paragraph("", s_left),
            Paragraph(f"<b>Date:</b> {date_str}", s_right),
        ])

    bill_rows.append([
        Paragraph(f"<b>Payment</b>", s_left),
        Paragraph(f"<b>Time:</b> {time_str}", s_right),
    ])
    bill_rows.append([
        Paragraph(f"<b>Mode:</b> {payment_modes}", s_left),
        Paragraph("", s_right),
    ])

    bill_tbl = Table(bill_rows, colWidths=[receipt_w * 0.6, receipt_w * 0.4])
    bill_tbl.setStyle(TableStyle([
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("TOPPADDING",    (0, 0), (-1, -1), 1),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
        ("LEFTPADDING",   (0, 0), (-1, -1), 0),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 0),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(bill_tbl)

    # ── "Cash Memo / Invoice" heading ────────────────────────────────────
    hr(thickness=0.5, space_before=3, space_after=2)
    story.append(Paragraph("Cash Memo/Invoice", s_bold_c))
    hr(thickness=0.5, space_before=2, space_after=2)

    # ── Items Table ───────────────────────────────────────────────────────
    col_l = receipt_w * 0.58
    col_m = receipt_w * 0.27
    col_r = receipt_w * 0.15

    hdr = [
        Paragraph("Particulars/HSN", style("th", size=8, bold=True, align=TA_LEFT)),
        Paragraph("MRP/QTY/Disc",    style("th", size=8, bold=True, align=TA_CENTER)),
        Paragraph("Value\n(incl.\nTax)", style("th", size=8, bold=True, align=TA_RIGHT)),
    ]
    item_rows = [hdr]

    total_qty = Decimal("0")
    total_items = len(items)

    for item in items:
        total_qty += item.qty
        mrp_display = float(item.unit_price)
        qty_display = float(item.qty)
        total_mrp   = mrp_display * qty_display
        disc_amt    = total_mrp * float(item.discount) / 100

        # Compact item code from HSN or item_id
        item_code = item.hsn_code or str(item.item_id)

        particulars = (
            f"{item_code}<br/>"
            f"<b>{item.item_name[:35]}</b><br/>"
            f"<font size='7' color='gray'>{item.hsn_code or ''}</font>"
        )
        mrp_block = (
            f"MRP: {mrp_display:.0f}<br/>"
            f"QTY: {qty_display:.0f}<br/>"
            f"Total MRP:<br/>{total_mrp:.2f}<br/>"
            f"Disc.: {disc_amt:.0f}"
        )

        item_rows.append([
            Paragraph(particulars, s_left_sm),
            Paragraph(mrp_block,   style("mrp", size=7, align=TA_CENTER)),
            Paragraph(f"{float(item.line_total):.2f}", s_right),
        ])

    items_tbl = Table(item_rows, colWidths=[col_l, col_m, col_r])
    items_tbl.setStyle(TableStyle([
        ("FONTSIZE",      (0, 0), (-1, -1), 7),
        ("TOPPADDING",    (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ("LEFTPADDING",   (0, 0), (-1, -1), 1),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 1),
        ("VALIGN",        (0, 0), (-1, -1), "TOP"),
        ("GRID",          (0, 0), (-1, -1), 0.3, colors.black),
        ("LINEBELOW",     (0, 0), (-1, 0),  0.8, colors.black),
        ("BACKGROUND",    (0, 0), (-1, 0),  colors.HexColor("#f0f0f0")),
    ]))
    story.append(items_tbl)

    # ── Summary Footer ────────────────────────────────────────────────────
    cgst_val  = float(invoice.cgst)
    sgst_val  = float(invoice.sgst)
    disc_total = float(invoice.discount_amt)
    grand     = float(invoice.grand_total)

    summary_rows = [
        [
            Paragraph(f"Total Items: {total_items}", s_left_sm),
            Paragraph(f"CGST(Rs.): {cgst_val:.2f}", s_right),
        ],
        [
            Paragraph(f"Total Qty: {float(total_qty):.0f}", s_left_sm),
            Paragraph(f"SGST(Rs.): {sgst_val:.2f}", s_right),
        ],
        [
            Paragraph("Gift Certificate Amt:0", s_left_sm),
            Paragraph(f"Total Disc: {disc_total:.2f}", s_right),
        ],
        [
            Paragraph("CC Used:0", s_left_sm),
            Paragraph("CC Earned: 0", s_right),
        ],
        [
            Paragraph("Gift Card Amt: 0", s_left_sm),
            Paragraph(
                f"Total Amt (Incl Tax):{grand:.2f}",
                style("ta", size=7, align=TA_RIGHT),
            ),
        ],
    ]
    sum_tbl = Table(summary_rows, colWidths=[receipt_w * 0.5, receipt_w * 0.5])
    sum_tbl.setStyle(TableStyle([
        ("FONTSIZE",      (0, 0), (-1, -1), 7),
        ("TOPPADDING",    (0, 0), (-1, -1), 1),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
        ("LEFTPADDING",   (0, 0), (-1, -1), 1),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 1),
        ("GRID",          (0, 0), (-1, -1), 0.3, colors.black),
    ]))
    story.append(sum_tbl)

    # Grand Total row
    grand_tbl = Table(
        [[Paragraph(f"Grand Total {grand:.2f}", style("gt", size=10, bold=True, align=TA_RIGHT))]],
        colWidths=[receipt_w],
    )
    grand_tbl.setStyle(TableStyle([
        ("LINEABOVE",  (0, 0), (-1, 0), 0.8, colors.black),
        ("LINEBELOW",  (0, 0), (-1, 0), 0.8, colors.black),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.append(grand_tbl)

    # ── Tax Details Table ─────────────────────────────────────────────────
    sp(3)
    story.append(Paragraph("Tax Details", style("td_hd", size=9, bold=True)))
    sp(1)

    # Group by tax slab
    tax_slabs: dict = {}
    for item in items:
        slab = item.tax_slab
        if slab not in tax_slabs:
            tax_slabs[slab] = {"taxable": Decimal("0"), "cgst": Decimal("0"), "sgst": Decimal("0")}
        # taxable = line_total - tax_amt
        taxable = item.line_total - item.tax_amt
        tax_slabs[slab]["taxable"] += taxable
        tax_slabs[slab]["cgst"]    += item.tax_amt / 2
        tax_slabs[slab]["sgst"]    += item.tax_amt / 2

    tax_header = [
        Paragraph("Taxable\nAmount", style("txh", size=7, bold=True, align=TA_LEFT)),
        Paragraph("GST (%)", style("txh", size=7, bold=True)),
        Paragraph("GST (Rs.)", style("txh", size=7, bold=True)),
        Paragraph("Total\nTax\n(Rs.)", style("txh", size=7, bold=True, align=TA_RIGHT)),
    ]
    tax_rows = [tax_header]
    total_taxable = Decimal("0")
    total_cgst_sum = Decimal("0")
    total_sgst_sum = Decimal("0")

    for slab, vals in sorted(tax_slabs.items()):
        half = slab / 2
        tax_rows.append([
            Paragraph(f"{float(vals['taxable']):.2f}", s_left_sm),
            Paragraph(f"CGST:{half}\nSGST:{half}", style("ts", size=7, align=TA_CENTER)),
            Paragraph(
                f"CGST:{float(vals['cgst']):.2f}\nSGST:{float(vals['sgst']):.2f}",
                style("ts2", size=7, align=TA_CENTER),
            ),
            Paragraph(
                f"{float(vals['cgst'] + vals['sgst']):.2f}",
                style("ts3", size=7, align=TA_RIGHT),
            ),
        ])
        total_taxable  += vals["taxable"]
        total_cgst_sum += vals["cgst"]
        total_sgst_sum += vals["sgst"]

    # Total row
    tax_rows.append([
        Paragraph("Total", style("tot", size=7, bold=True, align=TA_LEFT)),
        Paragraph("", s_small),
        Paragraph(
            f"CGST:\n{float(total_cgst_sum):.2f}\nSGST:\n{float(total_sgst_sum):.2f}",
            style("tot2", size=7, bold=True, align=TA_CENTER),
        ),
        Paragraph(
            f"{float(total_cgst_sum + total_sgst_sum):.2f}",
            style("tot3", size=7, bold=True, align=TA_RIGHT),
        ),
    ])

    col_w4 = [receipt_w * 0.28, receipt_w * 0.22, receipt_w * 0.28, receipt_w * 0.22]
    tax_tbl = Table(tax_rows, colWidths=col_w4)
    tax_tbl.setStyle(TableStyle([
        ("FONTSIZE",      (0, 0), (-1, -1), 7),
        ("TOPPADDING",    (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ("LEFTPADDING",   (0, 0), (-1, -1), 1),
        ("RIGHTPADDING",  (0, 0), (-1, -1), 1),
        ("GRID",          (0, 0), (-1, -1), 0.3, colors.black),
        ("BACKGROUND",    (0, 0), (-1, 0),  colors.HexColor("#f0f0f0")),
        ("FONTNAME",      (0, 0), (-1, 0),  "Helvetica-Bold"),
        ("LINEABOVE",     (0, -1), (-1, -1), 0.8, colors.black),
    ]))
    story.append(tax_tbl)

    # ── Terms & Conditions ────────────────────────────────────────────────
    if terms_text:
        sp(4)
        story.append(Paragraph("<b>Terms and Conditions -</b>", s_left))
        sp(1)
        for line in terms_text.splitlines():
            line = line.strip()
            if line:
                story.append(Paragraph(line, s_left_sm))

    # ── Footer ────────────────────────────────────────────────────────────
    hr(thickness=0.5, space_before=4, space_after=2)
    for line in footer_text.splitlines():
        line = line.strip()
        if line:
            story.append(Paragraph(line, s_small))
    sp(2)
    story.append(Paragraph("Thank You For Shopping With Us!", s_bold_c))
    story.append(Paragraph("☺", style("smiley", size=12)))

    doc.build(story)
    return buf.getvalue()
