import enum
from sqlalchemy import (
    Column, Integer, String, Numeric, DateTime, Enum, ForeignKey, Text, func
)
from sqlalchemy.orm import relationship
from app.database import Base


class InvoiceType(str, enum.Enum):
    SALE = "SALE"
    RETURN = "RETURN"
    ESTIMATE = "ESTIMATE"


class InvoiceStatus(str, enum.Enum):
    PAID = "PAID"
    PARTIAL = "PARTIAL"
    CANCELLED = "CANCELLED"


class PaymentMode(str, enum.Enum):
    CASH = "CASH"
    UPI = "UPI"
    CARD = "CARD"
    CHEQUE = "CHEQUE"
    CREDIT = "CREDIT"


class UdhaarStatus(str, enum.Enum):
    PENDING = "PENDING"
    PARTIAL = "PARTIAL"
    SETTLED = "SETTLED"


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_no = Column(String(30), unique=True, nullable=False, index=True)
    type = Column(Enum(InvoiceType), nullable=False, default=InvoiceType.SALE)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    staff_id = Column(Integer, ForeignKey("staff.id"), nullable=False)
    linked_invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    subtotal = Column(Numeric(12, 2), nullable=False, default=0)
    discount_amt = Column(Numeric(12, 2), nullable=False, default=0)
    taxable_amt = Column(Numeric(12, 2), nullable=False, default=0)
    cgst = Column(Numeric(12, 2), nullable=False, default=0)
    sgst = Column(Numeric(12, 2), nullable=False, default=0)
    igst = Column(Numeric(12, 2), nullable=False, default=0)
    total_tax = Column(Numeric(12, 2), nullable=False, default=0)
    grand_total = Column(Numeric(12, 2), nullable=False, default=0)
    round_off = Column(Numeric(5, 2), nullable=False, default=0)
    amount_paid = Column(Numeric(12, 2), nullable=False, default=0)
    amount_due = Column(Numeric(12, 2), nullable=False, default=0)
    status = Column(Enum(InvoiceStatus), nullable=False, default=InvoiceStatus.PAID)
    notes = Column(Text, nullable=True)
    pdf_url = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    synced_at = Column(DateTime(timezone=True), nullable=True)

    customer = relationship("Customer", back_populates="invoices")
    staff = relationship("Staff", back_populates="invoices")
    items = relationship("InvoiceItem", back_populates="invoice", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="invoice", cascade="all, delete-orphan")
    udhaar = relationship("Udhaar", back_populates="invoice", uselist=False)
    linked_invoice = relationship("Invoice", remote_side="Invoice.id", foreign_keys=[linked_invoice_id])


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    variant_id = Column(Integer, ForeignKey("item_variants.id"), nullable=True)
    item_name = Column(String(255), nullable=False)
    hsn_code = Column(String(20), nullable=True)
    qty = Column(Numeric(10, 3), nullable=False)
    unit_price = Column(Numeric(12, 2), nullable=False)
    discount = Column(Numeric(5, 2), nullable=False, default=0)
    tax_slab = Column(Integer, nullable=False, default=0)
    tax_amt = Column(Numeric(12, 2), nullable=False, default=0)
    line_total = Column(Numeric(12, 2), nullable=False)

    invoice = relationship("Invoice", back_populates="items")
    item = relationship("Item", back_populates="invoice_items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    mode = Column(Enum(PaymentMode), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    reference = Column(String(100), nullable=True)
    paid_at = Column(DateTime(timezone=True), server_default=func.now())

    invoice = relationship("Invoice", back_populates="payments")


class Udhaar(Base):
    __tablename__ = "udhaars"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    amount_original = Column(Numeric(12, 2), nullable=False)
    amount_paid = Column(Numeric(12, 2), nullable=False, default=0)
    amount_due = Column(Numeric(12, 2), nullable=False)
    status = Column(Enum(UdhaarStatus), nullable=False, default=UdhaarStatus.PENDING)
    due_date = Column(DateTime(timezone=True), nullable=True)
    reminder_sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    customer = relationship("Customer", back_populates="udhaars")
    invoice = relationship("Invoice", back_populates="udhaar")
