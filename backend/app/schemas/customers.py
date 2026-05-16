from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel
from app.models.customers import LoyaltyType


class CustomerCreate(BaseModel):
    name: str
    phone: str
    address: Optional[str] = None
    city: Optional[str] = None
    gstin: Optional[str] = None
    credit_limit: Decimal = Decimal("0")
    notes: Optional[str] = None


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    gstin: Optional[str] = None
    credit_limit: Optional[Decimal] = None
    notes: Optional[str] = None


class CustomerOut(BaseModel):
    id: int
    name: str
    phone: str
    address: Optional[str]
    city: Optional[str]
    gstin: Optional[str]
    credit_limit: Decimal
    credit_balance: Decimal
    loyalty_points: int
    total_purchases: Decimal
    visit_count: int
    last_visit_at: Optional[datetime]
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class CustomerSearchOut(BaseModel):
    id: int
    name: str
    phone: str
    credit_balance: Decimal
    loyalty_points: int

    model_config = {"from_attributes": True}


class LoyaltyTransactionOut(BaseModel):
    id: int
    customer_id: int
    invoice_id: Optional[int]
    transaction_type: LoyaltyType
    points: int
    balance_after: int
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}
