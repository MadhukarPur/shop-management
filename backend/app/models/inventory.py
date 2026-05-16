import enum
from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, Enum, Numeric,
    ForeignKey, CheckConstraint, UniqueConstraint, Text, func
)
from sqlalchemy.orm import relationship
from app.database import Base


class ItemCategory(str, enum.Enum):
    GARMENT = "GARMENT"
    FABRIC = "FABRIC"
    ACCESSORY = "ACCESSORY"


class ItemUnit(str, enum.Enum):
    PIECE = "PIECE"
    METRE = "METRE"
    SET = "SET"
    KG = "KG"
    ROLL = "ROLL"


class AdjustmentReason(str, enum.Enum):
    RECOUNT = "RECOUNT"
    DAMAGE = "DAMAGE"
    RESTOCK = "RESTOCK"
    SAMPLE = "SAMPLE"
    RETURN = "RETURN"
    THEFT = "THEFT"


class Item(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String(100), unique=True, nullable=False, index=True)
    barcode = Column(String(100), unique=True, nullable=True, index=True)
    name = Column(String(255), nullable=False)
    name_local = Column(String(255), nullable=True)
    category = Column(Enum(ItemCategory), nullable=False)
    brand = Column(String(100), nullable=True)
    hsn_code = Column(String(20), nullable=True)
    unit = Column(Enum(ItemUnit), nullable=False, default=ItemUnit.PIECE)
    cost_price = Column(Numeric(12, 2), nullable=False, default=0)
    selling_price = Column(Numeric(12, 2), nullable=False, default=0)
    mrp = Column(Numeric(12, 2), nullable=True)
    tax_slab = Column(Integer, nullable=False, default=5)
    reorder_level = Column(Integer, nullable=False, default=10)
    has_variants = Column(Boolean, default=False, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    image_url = Column(String(500), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    variants = relationship("ItemVariant", back_populates="item", cascade="all, delete-orphan")
    stock = relationship("Stock", back_populates="item", uselist=False, foreign_keys="Stock.item_id")
    adjustments = relationship("StockAdjustment", back_populates="item")
    invoice_items = relationship("InvoiceItem", back_populates="item")
    po_items = relationship("PurchaseOrderItem", back_populates="item")


class ItemVariant(Base):
    __tablename__ = "item_variants"
    __table_args__ = (UniqueConstraint("item_id", "size", "color", name="uq_variant_item_size_color"),)

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    size = Column(String(50), nullable=True)
    color = Column(String(50), nullable=True)
    barcode = Column(String(100), unique=True, nullable=True)
    cost_price = Column(Numeric(12, 2), nullable=True)
    selling_price = Column(Numeric(12, 2), nullable=True)

    item = relationship("Item", back_populates="variants")
    stock = relationship("Stock", back_populates="variant", uselist=False, foreign_keys="Stock.variant_id")


class Stock(Base):
    __tablename__ = "stock"
    __table_args__ = (
        CheckConstraint(
            "(item_id IS NOT NULL AND variant_id IS NULL) OR (item_id IS NULL AND variant_id IS NOT NULL)",
            name="ck_stock_one_ref",
        ),
        UniqueConstraint("item_id", name="uq_stock_item"),
        UniqueConstraint("variant_id", name="uq_stock_variant"),
    )

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=True)
    variant_id = Column(Integer, ForeignKey("item_variants.id"), nullable=True)
    qty_on_hand = Column(Numeric(10, 3), nullable=False, default=0)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    item = relationship("Item", back_populates="stock", foreign_keys=[item_id])
    variant = relationship("ItemVariant", back_populates="stock", foreign_keys=[variant_id])


class StockAdjustment(Base):
    __tablename__ = "stock_adjustments"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=False)
    staff_id = Column(Integer, ForeignKey("staff.id"), nullable=False)
    qty_before = Column(Numeric(10, 3), nullable=False)
    qty_delta = Column(Numeric(10, 3), nullable=False)
    qty_after = Column(Numeric(10, 3), nullable=False)
    reason = Column(Enum(AdjustmentReason), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    item = relationship("Item", back_populates="adjustments")
    staff = relationship("Staff")
