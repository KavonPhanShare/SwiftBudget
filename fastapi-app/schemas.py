from pydantic import BaseModel, HttpUrl, ConfigDict
from typing import Optional
from datetime import datetime
from uuid import UUID

class ProjectCreate(BaseModel):
    title: str
    description: str
    project_url: str | None = None
    image_url: str | None = None

class ProjectResponse(ProjectCreate):
    id: int
    created_at: datetime
    image_url: str | None = None

    class Config:
        from_attributes = True
        
class InventoryCreate(BaseModel):
    product_name: str
    brand_name: str | None = None
    barcode_digits: str
    product_size: str | None = None # <--- Add this

class InventoryProductResponse(BaseModel):
    id: UUID 
    product_name: str
    brand_name: str | None
    barcode_digits: str
    product_size: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
#Budgeting Schemas
# --- AUTH SCHEMAS ---
class UserCreate(BaseModel):
    username: str
    email: str
    password: str

# --- BILL SCHEMAS ---
class BillPaymentResponse(BaseModel):
    """Individual payment record for a bill"""
    id: int
    amount: float
    paid_at: datetime

    model_config = ConfigDict(from_attributes=True)

class BillPaymentCreate(BaseModel):
    """Schema for making an incremental payment on a bill"""
    amount: float
    note: str | None = None

class BillResponse(BaseModel):
    id: int
    name: str
    estimated_amount: float
    actual_amount: float
    is_paid: bool
    payments: list[BillPaymentResponse] = []

    model_config = ConfigDict(from_attributes=True)

# --- TRANSACTION SCHEMAS ---
class TransactionCreate(BaseModel):
    """Used for daily pocket spending logs"""
    amount: float
    description: str | None = "Daily Spend"
    category: str | None = "Pocket"
    
class PaymentCreate(BaseModel):
    amount: float
    note: str | None = "Sprint Payment"
    card_id: UUID

class PaymentResponse(BaseModel):
    id: int
    amount: float
    note: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

# --- THE MAIN DASHBOARD RESPONSE ---
class BudgetStatusResponse(BaseModel):
    cycle: str
    total_debt: float
    progress_percent: float
    pocket_money_remaining: float
    weekly_allowance: float
    days_until_payday: int
    bills: list[BillResponse]
    total_paid_this_month: float
    monthly_income: float
    sprint_target_payment: float

    model_config = ConfigDict(from_attributes=True)
    
class BudgetConfigCreate(BaseModel):
    """Schema for the initial onboarding data"""
    monthly_income: float
    sprint_target_payment: float
    card_name: str
    card_limit: float
    card_balance: float

class BudgetConfigResponse(BaseModel):
    """Schema for returning the saved config"""
    id: int
    monthly_income: float
    pay_day_of_month: int
    sprint_target_payment: float

    class Config:
        from_attributes = True
        
# --- BILL MANAGEMENT ---
class BillCreate(BaseModel):
    """Used when adding a new bill in Settings"""
    name: str
    estimated_amount: float

class BillUpdate(BaseModel):
    """Used if you want to edit an existing bill's name or estimate"""
    name: Optional[str] = None
    estimated_amount: Optional[float] = None
    is_paid: Optional[bool] = None

# --- CONFIG MANAGEMENT ---
class BudgetConfigUpdate(BaseModel):
    """Used to update global settings like Income or Sprint Goal"""
    monthly_income: Optional[float] = None
    pay_day_of_month: Optional[int] = None
    sprint_target_payment: Optional[float] = None

# --- CARD MANAGEMENT (For the Settings page) ---
class CreditCardCreate(BaseModel):
    name: str
    total_limit: float
    current_balance: float
    card_type: str = "card" # 'card' or 'loan'

class CreditCardUpdate(BaseModel):
    name: Optional[str] = None
    total_limit: Optional[float] = None
    current_balance: Optional[float] = None
    card_type: Optional[str] = None
    is_active: Optional[bool] = None

class CreditCardResponse(BaseModel):
    id: UUID # Use UUID type or string
    name: str
    total_limit: float
    current_balance: float
    card_type: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)
    
class BillSeed(BaseModel):
    name: str
    amount: float

class CardSeed(BaseModel):
    name: str
    total_limit: float
    current_balance: float
    card_type: str = "card"

class BudgetOnboard(BaseModel):
    monthly_income: float
    sprint_target_payment: float
    initial_bills: list[BillSeed]
    initial_cards: list[CardSeed] = []
    # Optional old fields for backward compatibility
    card_name: Optional[str] = None
    card_balance: Optional[float] = None
    card_limit: Optional[float] = None