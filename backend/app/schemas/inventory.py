from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from pydantic import BaseModel
from app.models.inventory import ItemCategory, ItemUnit, AdjustmentReason


class StockOut(BaseModel):
    id: int
    qty_on_hand: Decimal
    updated_at: Optional[datetime]

    model_config = {"from_attributes": True}


class VariantCreate(BaseModel):
    size: Optional[str] = None
    color: Optional[str] = None
    barcode: Optional[str] = None
    cost_price: Optional[Decimal] = None
    selling_price: Optional[Decimal] = None


class VariantOut(BaseModel):
    id: int
    item_id: int
    size: Optional[str]
    color: Optional[str]
    barcode: Optional[str]
    cost_price: Optional[Decimal]
    selling_price: Optional[Decimal]
    stock: Optional[StockOut]

    model_config = {"from_attributes": True}


class ItemCreate(BaseModel):
    sku: str
    barcode: Optional[str] = None
    name: str
    name_local: Optional[str] = None
    category: ItemCategory
    brand: Optional[str] = None
    hsn_code: Optional[str] = None
    unit: ItemUnit = ItemUnit.PIECE
    cost_price: Decimal = Decimal("0")
    selling_price: Decimal = Decimal("0")
    mrp: Optional[Decimal] = None
    tax_slab: int = 5
    reorder_level: int = 10
    has_variants: bool = False


class ItemUpdate(BaseModel):
    barcode: Optional[str] = None
    name: Optional[str] = None
    name_local: Optional[str] = None
    category: Optional[ItemCategory] = None
    brand: Optional[str] = None
    hsn_code: Optional[str] = None
    unit: Optional[ItemUnit] = None
    cost_price: Optional[Decimal] = None
    selling_price: Optional[Decimal] = None
    mrp: Optional[Decimal] = None
    tax_slab: Optional[int] = None
    reorder_level: Optional[int] = None
    is_active: Optional[bool] = None


class ItemOut(BaseModel):
    id: int
    sku: str
    barcode: Optional[str]
    name: str
    name_local: Optional[str]
    category: ItemCategory
    brand: Optional[str]
    hsn_code: Optional[str]
    unit: ItemUnit
    cost_price: Decimal
    selling_price: Decimal
    mrp: Optional[Decimal]
    tax_slab: int
    reorder_level: int
    has_variants: bool
    is_active: bool
    image_url: Optional[str]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]
    stock: Optional[StockOut]
    variants: List[VariantOut] = []

    model_config = {"from_attributes": True}


class ItemSearchOut(BaseModel):
    id: int
    sku: str
    name: str
    unit: ItemUnit
    selling_price: Decimal
    tax_slab: int
    stock: Optional[StockOut]
    has_variants: bool
    variants: List[VariantOut] = []

    model_config = {"from_attributes": True}


class StockAdjustmentCreate(BaseModel):
    item_id: int
    qty_before: Decimal
    qty_delta: Decimal
    reason: AdjustmentReason
    notes: Optional[str] = None


class StockAdjustmentOut(BaseModel):
    id: int
    item_id: int
    staff_id: int
    qty_before: Decimal
    qty_delta: Decimal
    qty_after: Decimal
    reason: AdjustmentReason
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}
