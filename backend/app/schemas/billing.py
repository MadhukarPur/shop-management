from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel
from app.models.billing import InvoiceType, InvoiceStatus, PaymentMode, UdhaarStatus


class InvoiceItemCreate(BaseModel):
    item_id: int
    variant_id: Optional[int] = None
    qty: Decimal
    unit_price: Decimal
    discount: Decimal = Decimal("0")


class InvoiceItemOut(BaseModel):
    id: int
    item_id: int
    variant_id: Optional[int]
    item_name: str
    hsn_code: Optional[str]
    qty: Decimal
    unit_price: Decimal
    discount: Decimal
    tax_slab: int
    tax_amt: Decimal
    line_total: Decimal

    model_config = {"from_attributes": True}


class PaymentCreate(BaseModel):
    mode: PaymentMode
    amount: Decimal
    reference: Optional[str] = None


class PaymentOut(BaseModel):
    id: int
    invoice_id: int
    mode: PaymentMode
    amount: Decimal
    reference: Optional[str]
    paid_at: datetime

    model_config = {"from_attributes": True}


class InvoiceCreate(BaseModel):
    type: InvoiceType = InvoiceType.SALE
    customer_id: Optional[int] = None
    customer_state: Optional[str] = None
    linked_invoice_id: Optional[int] = None
    invoice_discount: Decimal = Decimal("0")
    notes: Optional[str] = None
    items: List[InvoiceItemCreate]
    payments: List[PaymentCreate]


class InvoiceOut(BaseModel):
    id: int
    invoice_no: str
    type: InvoiceType
    customer_id: Optional[int]
    staff_id: int
    linked_invoice_id: Optional[int]
    subtotal: Decimal
    discount_amt: Decimal
    taxable_amt: Decimal
    cgst: Decimal
    sgst: Decimal
    igst: Decimal
    total_tax: Decimal
    grand_total: Decimal
    round_off: Decimal
    amount_paid: Decimal
    amount_due: Decimal
    status: InvoiceStatus
    notes: Optional[str]
    pdf_url: Optional[str]
    created_at: datetime
    items: List[InvoiceItemOut] = []
    payments: List[PaymentOut] = []

    model_config = {"from_attributes": True}


class UdhaarOut(BaseModel):
    id: int
    customer_id: int
    invoice_id: int
    amount_original: Decimal
    amount_paid: Decimal
    amount_due: Decimal
    status: UdhaarStatus
    due_date: Optional[datetime]
    reminder_sent_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class UdhaarSettleRequest(BaseModel):
    amount: Decimal
    mode: PaymentMode = PaymentMode.CASH
    reference: Optional[str] = None


class AddPaymentRequest(BaseModel):
    mode: PaymentMode
    amount: Decimal
    reference: Optional[str] = None
