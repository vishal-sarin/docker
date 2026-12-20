from datetime import date, datetime
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class DairySettings(Base):
    __tablename__ = "dairy_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dairy_name: Mapped[str] = mapped_column(
        String(150), default="Shree Krishna Milk Producers Co-op Society"
    )
    dairy_code: Mapped[str] = mapped_column(String(50), default="AMCS-001")
    address: Mapped[str] = mapped_column(String(255), default="Main Road, Anand, Gujarat")
    phone: Mapped[str] = mapped_column(String(30), default="+91 98765 43210")
    default_language: Mapped[str] = mapped_column(String(10), default="en")
    snf_constant_a: Mapped[float] = mapped_column(Numeric(6, 4), default=0.25)
    snf_constant_b: Mapped[float] = mapped_column(Numeric(6, 4), default=0.21)
    snf_constant_c: Mapped[float] = mapped_column(Numeric(6, 4), default=0.36)
    scale_port: Mapped[str] = mapped_column(String(30), default="COM3 (9600 baud)")
    analyzer_port: Mapped[str] = mapped_column(String(30), default="COM4 (9600 baud)")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Farmer(Base):
    __tablename__ = "farmers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(150))
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    village: Mapped[str | None] = mapped_column(String(100), nullable=True)
    default_milk_type: Mapped[str] = mapped_column(String(20), default="cow")
    bank_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    account_number: Mapped[str | None] = mapped_column(String(50), nullable=True)
    ifsc_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    opening_balance: Mapped[float] = mapped_column(Numeric(12, 2), default=0.0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    collections: Mapped[list["MilkCollection"]] = relationship(back_populates="farmer")
    transactions: Mapped[list["FarmerTransaction"]] = relationship(back_populates="farmer")


class RateConfig(Base):
    __tablename__ = "rate_configs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    milk_type: Mapped[str] = mapped_column(String(20), unique=True)
    pricing_mode: Mapped[str] = mapped_column(String(30), default="fat_snf")
    fat_rate_per_kg: Mapped[float] = mapped_column(Numeric(10, 2), default=360.0)
    snf_rate_per_kg: Mapped[float] = mapped_column(Numeric(10, 2), default=240.0)
    fat_point_rate: Mapped[float] = mapped_column(Numeric(10, 2), default=7.5)
    min_fat: Mapped[float] = mapped_column(Numeric(4, 2), default=2.5)
    max_fat: Mapped[float] = mapped_column(Numeric(4, 2), default=10.0)
    min_snf: Mapped[float] = mapped_column(Numeric(4, 2), default=7.0)
    max_snf: Mapped[float] = mapped_column(Numeric(4, 2), default=10.0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class RateMatrix(Base):
    __tablename__ = "rate_matrix"
    __table_args__ = (UniqueConstraint("milk_type", "fat", "snf", name="uq_rate_matrix"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    milk_type: Mapped[str] = mapped_column(String(20), index=True)
    fat: Mapped[float] = mapped_column(Numeric(4, 1))
    snf: Mapped[float] = mapped_column(Numeric(4, 1))
    rate_per_litre: Mapped[float] = mapped_column(Numeric(10, 2))


class MilkCollection(Base):
    __tablename__ = "milk_collections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    collection_date: Mapped[date] = mapped_column(Date, index=True)
    shift: Mapped[str] = mapped_column(String(15), index=True)
    farmer_id: Mapped[int] = mapped_column(ForeignKey("farmers.id", ondelete="RESTRICT"), index=True)
    milk_type: Mapped[str] = mapped_column(String(20))
    litres: Mapped[float] = mapped_column(Numeric(10, 2))
    fat: Mapped[float] = mapped_column(Numeric(5, 2))
    snf: Mapped[float] = mapped_column(Numeric(5, 2))
    clr: Mapped[float | None] = mapped_column(Numeric(5, 2), nullable=True)
    rate_per_litre: Mapped[float] = mapped_column(Numeric(10, 2))
    total_amount: Mapped[float] = mapped_column(Numeric(12, 2))
    entry_mode: Mapped[str] = mapped_column(String(20), default="manual")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    farmer: Mapped["Farmer"] = relationship(back_populates="collections")


class LocalSale(Base):
    __tablename__ = "local_sales"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    sale_date: Mapped[date] = mapped_column(Date, index=True)
    shift: Mapped[str] = mapped_column(String(15))
    customer_name: Mapped[str] = mapped_column(String(150))
    milk_type: Mapped[str] = mapped_column(String(20), default="cow")
    litres: Mapped[float] = mapped_column(Numeric(10, 2))
    rate_per_litre: Mapped[float] = mapped_column(Numeric(10, 2))
    total_amount: Mapped[float] = mapped_column(Numeric(12, 2))
    payment_status: Mapped[str] = mapped_column(String(20), default="paid")
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )


class FarmerTransaction(Base):
    __tablename__ = "farmer_transactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    tx_date: Mapped[date] = mapped_column(Date, index=True)
    farmer_id: Mapped[int] = mapped_column(ForeignKey("farmers.id", ondelete="RESTRICT"), index=True)
    tx_type: Mapped[str] = mapped_column(String(30))
    amount: Mapped[float] = mapped_column(Numeric(12, 2))
    payment_mode: Mapped[str] = mapped_column(String(30), default="cash")
    remarks: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    farmer: Mapped["Farmer"] = relationship(back_populates="transactions")
