from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import String, Text, DateTime, func, Float, JSON, Integer, Boolean, ForeignKey
from datetime import datetime, timezone
import uuid
from database import Base
from pgvector.sqlalchemy import Vector
import uuid

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    email: Mapped[str] = mapped_column(String(100), unique=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    
    # Updated to match your Mapped[str] style
    is_approved: Mapped[bool] = mapped_column(Boolean, default=False)
    role: Mapped[str] = mapped_column(String(20), default="user")
    
    # Relationships
    budget_config: Mapped["BudgetConfig"] = relationship(back_populates="user", uselist=False)
    cycles: Mapped[list["BudgetCycle"]] = relationship(back_populates="user")
    cards: Mapped[list["CreditCard"]] = relationship(back_populates="user")

class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(Text)
    project_url: Mapped[str | None] = mapped_column(String(255)) 
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    image_url: Mapped[str | None] = mapped_column(String(255))
    
class Guestbook(Base):
    __tablename__ = "guestbook"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(50), default="Guest")
    message: Mapped[str] = mapped_column(Text) # Using Text for longer messages
    created_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc)
    )
    
class SystemMetric(Base):
    __tablename__ = "system_metrics"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    cpu_usage: Mapped[float] = mapped_column()
    memory_usage: Mapped[float] = mapped_column()
    temperature: Mapped[float] = mapped_column()
    timestamp: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc)
    )
    
class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id: Mapped[int] = mapped_column(primary_key=True)
    filename: Mapped[str] = mapped_column(String(255))
    content: Mapped[str] = mapped_column(Text)
    
    # pgvector specific column - matches the modern mapped style
    # 384 dimensions is the standard for the all-MiniLM-L6-v2 model
    embedding: Mapped[Vector] = mapped_column(Vector(384))
    
    # Consistent with your Project model
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        default=lambda: datetime.now(timezone.utc)
    )
    
class InventoryProduct(Base):
    __tablename__ = "products"
    __table_args__ = {"schema": "inventory"}

    # Primary Key using UUID
    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True, 
        default=uuid.uuid4, 
        index=True
    )
    
    product_name: Mapped[str] = mapped_column(String(100), nullable=False)
    brand_name: Mapped[str | None] = mapped_column(String(100))
    product_size: Mapped[str | None] = mapped_column(String(50))
    
    # Barcode should be unique and indexed for fast lookups
    barcode_digits: Mapped[str] = mapped_column(
        String(50), 
        unique=True, 
        index=True, 
        nullable=False
    )
    
    # Using server_default ensures the DB handles the timestamp logic
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        server_default=func.now()
    )
#Budgeting Models
class BudgetConfig(Base):
    __tablename__ = "budget_configs"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    
    monthly_income: Mapped[float] = mapped_column(Float, default=139000.0)
    pay_day_of_month: Mapped[int] = mapped_column(Integer, default=25)
    sprint_target_payment: Mapped[float] = mapped_column(Float, default=35000.0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), onupdate=func.now(), default=lambda: datetime.now(timezone.utc)
    )

    user: Mapped["User"] = relationship(back_populates="budget_config")

class CreditCard(Base):
    __tablename__ = "credit_cards"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(50)) 
    total_limit: Mapped[float] = mapped_column(Float)
    current_balance: Mapped[float] = mapped_column(Float)
    card_type: Mapped[str] = mapped_column(String(20), default="card") # 'card' or 'loan'
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    user: Mapped["User"] = relationship(back_populates="cards")

class BudgetCycle(Base):
    __tablename__ = "budget_cycles"
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    cycle_period: Mapped[str] = mapped_column(String(7), index=True) # "2026-04"
    rollover_amount: Mapped[float] = mapped_column(Float, default=0.0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="cycles")
    bills: Mapped[list["MonthlyBill"]] = relationship(back_populates="cycle")
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="cycle")

# --- UPDATE YOUR EXISTING MonthlyBill CLASS ---
class MonthlyBill(Base):
    __tablename__ = "monthly_bills"
    id: Mapped[int] = mapped_column(primary_key=True)
    cycle_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("budget_cycles.id"))
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id")) 
    name: Mapped[str] = mapped_column(String(50))
    estimated_amount: Mapped[float] = mapped_column(Float)
    
    # actual_amount now acts as the "Total Paid So Far"
    actual_amount: Mapped[float] = mapped_column(Float, default=0.0)
    is_paid: Mapped[bool] = mapped_column(Boolean, default=False)

    cycle: Mapped["BudgetCycle"] = relationship(back_populates="bills")
    
    # ADD THIS LINE:
    payments: Mapped[list["BillPayment"]] = relationship(back_populates="bill", cascade="all, delete-orphan")
    
class BillPayment(Base):
    __tablename__ = "bill_payments"
    id: Mapped[int] = mapped_column(primary_key=True)
    bill_id: Mapped[int] = mapped_column(ForeignKey("monthly_bills.id"))
    amount: Mapped[float] = mapped_column(Float)
    # ADD THIS LINE:
    note: Mapped[str | None] = mapped_column(String(100)) 
    paid_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    bill: Mapped["MonthlyBill"] = relationship(back_populates="payments")

class Transaction(Base):
    __tablename__ = "transactions"
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    cycle_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("budget_cycles.id"))
    tx_type: Mapped[str] = mapped_column(String(20)) # 'pocket_spend', 'debt_payment', 'income'
    description: Mapped[str] = mapped_column(String(100))
    amount: Mapped[float] = mapped_column(Float)
    card_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("credit_cards.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    cycle: Mapped["BudgetCycle"] = relationship(back_populates="transactions")