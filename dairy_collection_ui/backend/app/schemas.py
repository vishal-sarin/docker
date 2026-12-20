from datetime import date, datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


MilkType = Literal["cow", "buffalo", "mix"]
ShiftType = Literal["morning", "evening"]
PricingMode = Literal["fat_snf", "fat_only", "matrix"]
TxType = Literal["payout", "advance", "feed_deduction", "bonus"]


class SettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    dairy_name: str
    dairy_code: str
    address: Optional[str] = None
    phone: Optional[str] = None
    default_language: str
    snf_constant_a: float
    snf_constant_b: float
    snf_constant_c: float
    scale_port: Optional[str] = None
    analyzer_port: Optional[str] = None


class SettingsUpdate(BaseModel):
    dairy_name: str
    dairy_code: str
    address: Optional[str] = None
    phone: Optional[str] = None
    default_language: Literal["en", "hi", "gu"] = "en"
    snf_constant_a: float = 0.25
    snf_constant_b: float = 0.21
    snf_constant_c: float = 0.36
    scale_port: Optional[str] = None
    analyzer_port: Optional[str] = None


class FarmerBase(BaseModel):
    code: str = Field(..., min_length=1, max_length=20)
    name: str = Field(..., min_length=1, max_length=150)
    phone: Optional[str] = None
    village: Optional[str] = None
    default_milk_type: MilkType = "cow"
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    ifsc_code: Optional[str] = None
    opening_balance: float = 0.0
    is_active: bool = True


class FarmerCreate(FarmerBase):
    pass


class FarmerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    village: Optional[str] = None
    default_milk_type: Optional[MilkType] = None
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    ifsc_code: Optional[str] = None
    opening_balance: Optional[float] = None
    is_active: Optional[bool] = None


class FarmerOut(FarmerBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


class RateConfigOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    milk_type: MilkType
    pricing_mode: PricingMode
    fat_rate_per_kg: float
    snf_rate_per_kg: float
    fat_point_rate: float
    min_fat: float
    max_fat: float
    min_snf: float
    max_snf: float


class RateConfigUpdate(BaseModel):
    pricing_mode: PricingMode
    fat_rate_per_kg: float = Field(..., gt=0)
    snf_rate_per_kg: float = Field(..., ge=0)
    fat_point_rate: float = Field(..., gt=0)
    min_fat: float = 2.5
    max_fat: float = 10.0
    min_snf: float = 7.0
    max_snf: float = 10.0


class RateCalcRequest(BaseModel):
    milk_type: MilkType
    fat: float = Field(..., gt=0, le=15)
    snf: Optional[float] = Field(default=None, gt=0, le=15)
    clr: Optional[float] = Field(default=None, gt=0, le=45)
    litres: float = Field(default=1.0, gt=0)


class RateCalcResponse(BaseModel):
    milk_type: MilkType
    fat: float
    snf: float
    rate_per_litre: float
    total_amount: float
    pricing_mode: str


class RateMatrixCell(BaseModel):
    fat: float
    snf: float
    rate_per_litre: float


class RateMatrixBulkUpdate(BaseModel):
    milk_type: MilkType
    cells: list[RateMatrixCell]


class CollectionCreate(BaseModel):
    collection_date: date
    shift: ShiftType
    farmer_id: int
    milk_type: MilkType
    litres: float = Field(..., gt=0)
    fat: float = Field(..., gt=0, le=15)
    snf: float = Field(..., gt=0, le=15)
    clr: Optional[float] = None
    entry_mode: Literal["manual", "auto_hardware"] = "manual"


class CollectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    collection_date: date
    shift: str
    farmer_id: int
    farmer_code: str = ""
    farmer_name: str = ""
    milk_type: str
    litres: float
    fat: float
    snf: float
    clr: Optional[float] = None
    rate_per_litre: float
    total_amount: float
    entry_mode: str
    created_at: datetime


class LocalSaleCreate(BaseModel):
    sale_date: date
    shift: ShiftType
    customer_name: str = Field(..., min_length=1)
    milk_type: MilkType = "cow"
    litres: float = Field(..., gt=0)
    rate_per_litre: float = Field(..., gt=0)
    payment_status: Literal["paid", "credit"] = "paid"
    notes: Optional[str] = None


class LocalSaleOut(LocalSaleCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    total_amount: float
    created_at: datetime


class FarmerTransactionCreate(BaseModel):
    tx_date: date
    farmer_id: int
    tx_type: TxType
    amount: float = Field(..., gt=0)
    payment_mode: Literal["cash", "bank_transfer", "upi"] = "cash"
    remarks: Optional[str] = None


class FarmerTransactionOut(FarmerTransactionCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    farmer_code: str = ""
    farmer_name: str = ""
    created_at: datetime


class BillingSummaryItem(BaseModel):
    farmer_id: int
    farmer_code: str
    farmer_name: str
    phone: Optional[str] = None
    total_litres: float
    avg_fat: float
    avg_snf: float
    gross_milk_amount: float
    bonuses: float
    deductions_and_advances: float
    payouts_made: float
    net_payable: float
