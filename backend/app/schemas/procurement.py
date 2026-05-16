from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel
from app.models.procurement import POStatus


class SupplierCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    gstin: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None


class SupplierUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    gstin: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None


class SupplierOut(BaseModel):
    id: int
    name: str
    phone: Optional[str]
    gstin: Optional[str]
    address: Optional[str]
    city: Optional[str]
    balance: Decimal
    created_at: datetime

    model_config = {"from_attributes": True}


class POItemCreate(BaseModel):
    item_id: int
    qty_ordered: Decimal
    cost_price: Decimal


class POItemReceive(BaseModel):
    item_id: int
    qty_received: Decimal


class POItemOut(BaseModel):
    id: int
    item_id: int
    qty_ordered: Decimal
    qty_received: Decimal
    cost_price: Decimal

    model_config = {"from_attributes": True}


class POCreate(BaseModel):
    supplier_id: int
    notes: Optional[str] = None
    expected_at: Optional[datetime] = None
    items: List[POItemCreate]


class POUpdate(BaseModel):
    notes: Optional[str] = None
    expected_at: Optional[datetime] = None
    items: Optional[List[POItemCreate]] = None


class POOut(BaseModel):
    id: int
    po_number: str
    supplier_id: int
    staff_id: int
    status: POStatus
    total_amount: Decimal
    notes: Optional[str]
    ordered_at: Optional[datetime]
    expected_at: Optional[datetime]
    received_at: Optional[datetime]
    created_at: datetime
    supplier: Optional[SupplierOut] = None
    items: List[POItemOut] = []

    model_config = {"from_attributes": True}


class POReceiveRequest(BaseModel):
    items: List[POItemReceive]
