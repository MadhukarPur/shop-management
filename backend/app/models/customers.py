import enum
from sqlalchemy import (
    Column, Integer, String, Numeric, DateTime, Text, Enum, ForeignKey, func
)
from sqlalchemy.orm import relationship
from app.database import Base


class LoyaltyType(str, enum.Enum):
    EARN = "EARN"
    REDEEM = "REDEEM"
    ADJUST = "ADJUST"


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    phone = Column(String(20), unique=True, nullable=False, index=True)
    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    gstin = Column(String(20), nullable=True)
    credit_limit = Column(Numeric(12, 2), nullable=False, default=0)
    credit_balance = Column(Numeric(12, 2), nullable=False, default=0)
    loyalty_points = Column(Integer, nullable=False, default=0)
    total_purchases = Column(Numeric(12, 2), nullable=False, default=0)
    visit_count = Column(Integer, nullable=False, default=0)
    last_visit_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    invoices = relationship("Invoice", back_populates="customer")
    loyalty_transactions = relationship("LoyaltyTransaction", back_populates="customer")
    udhaars = relationship("Udhaar", back_populates="customer")


class LoyaltyTransaction(Base):
    __tablename__ = "loyalty_transactions"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    transaction_type = Column(Enum(LoyaltyType), nullable=False)
    points = Column(Integer, nullable=False)
    balance_after = Column(Integer, nullable=False)
    notes = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    customer = relationship("Customer", back_populates="loyalty_transactions")
    invoice = relationship("Invoice")
