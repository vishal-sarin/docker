from datetime import date, timedelta
from sqlalchemy.orm import Session
from app.models import (
    DairySettings,
    Farmer,
    FarmerTransaction,
    LocalSale,
    MilkCollection,
    RateConfig,
    RateMatrix,
)


def compute_snf_from_clr(clr: float, fat: float, settings: DairySettings | None) -> float:
    a = float(settings.snf_constant_a) if settings else 0.25
    b = float(settings.snf_constant_b) if settings else 0.21
    c = float(settings.snf_constant_c) if settings else 0.36
    return round((clr * a) + (fat * b) + c, 2)


def calculate_milk_rate(
    db: Session, milk_type: str, fat: float, snf: float
) -> tuple[float, str]:
    config = db.query(RateConfig).filter(RateConfig.milk_type == milk_type).first()
    if not config:
        # Fallback default two-axis calculation
        rate = round((fat * 360.0 / 100.0) + (snf * 240.0 / 100.0), 2)
        return rate, "fat_snf"

    mode = config.pricing_mode
    if mode == "matrix":
        f_round = round(fat, 1)
        s_round = round(snf, 1)
        cell = (
            db.query(RateMatrix)
            .filter(
                RateMatrix.milk_type == milk_type,
                RateMatrix.fat == f_round,
                RateMatrix.snf == s_round,
            )
            .first()
        )
        if cell:
            return round(float(cell.rate_per_litre), 2), "matrix"
        # Fallback to two-axis if exact matrix cell missing
        mode = "fat_snf"

    if mode == "fat_only":
        rate = round(fat * float(config.fat_point_rate), 2)
        return rate, "fat_only"

    # fat_snf two-axis pricing
    rate = round(
        (fat * float(config.fat_rate_per_kg) / 100.0)
        + (snf * float(config.snf_rate_per_kg) / 100.0),
        2,
    )
    return rate, "fat_snf"


def seed_initial_data(db: Session) -> None:
    if not db.query(DairySettings).first():
        db.add(
            DairySettings(
                dairy_name="Shree Krishna Milk Producers Co-op Society",
                dairy_code="AMCS-GJ-104",
                address="Station Road, Anand, Gujarat - 388001",
                phone="+91 98765 43210",
                default_language="en",
            )
        )

    if db.query(RateConfig).count() == 0:
        db.add_all(
            [
                RateConfig(
                    milk_type="cow",
                    pricing_mode="fat_snf",
                    fat_rate_per_kg=360.0,
                    snf_rate_per_kg=240.0,
                    fat_point_rate=7.80,
                ),
                RateConfig(
                    milk_type="buffalo",
                    pricing_mode="fat_snf",
                    fat_rate_per_kg=450.0,
                    snf_rate_per_kg=280.0,
                    fat_point_rate=8.90,
                ),
                RateConfig(
                    milk_type="mix",
                    pricing_mode="fat_snf",
                    fat_rate_per_kg=400.0,
                    snf_rate_per_kg=250.0,
                    fat_point_rate=8.20,
                ),
            ]
        )

    if db.query(Farmer).count() == 0:
        farmers = [
            Farmer(
                code="101",
                name="Rameshbhai Patel",
                phone="9825011223",
                village="Boriavi",
                default_milk_type="buffalo",
                bank_name="State Bank of India",
                account_number="30451289011",
                ifsc_code="SBIN0001234",
            ),
            Farmer(
                code="102",
                name="Sureshbhai Parmar",
                phone="9825044556",
                village="Boriavi",
                default_milk_type="cow",
                bank_name="Bank of Baroda",
                account_number="0891010004521",
                ifsc_code="BARB0BORIAV",
            ),
            Farmer(
                code="103",
                name="Kantibhai Chaudhary",
                phone="9879077889",
                village="Chikhodra",
                default_milk_type="buffalo",
                bank_name="HDFC Bank",
                account_number="5010023456789",
                ifsc_code="HDFC0000412",
            ),
            Farmer(
                code="104",
                name="Geetaben Solanki",
                phone="9909033445",
                village="Gamdi",
                default_milk_type="cow",
                bank_name="Bank of Baroda",
                account_number="0891010009912",
                ifsc_code="BARB0ANANDX",
            ),
            Farmer(
                code="105",
                name="Maheshbhai Gohil",
                phone="9724055667",
                village="Boriavi",
                default_milk_type="mix",
                bank_name="State Bank of India",
                account_number="31224567890",
                ifsc_code="SBIN0001234",
            ),
        ]
        db.add_all(farmers)
        db.flush()

        today = date.today()
        yesterday = today - timedelta(days=1)
        sample_entries = [
            (today, "morning", farmers[0].id, "buffalo", 18.5, 6.8, 9.1, 29.0, "auto_hardware"),
            (today, "morning", farmers[1].id, "cow", 24.0, 4.2, 8.5, 28.0, "auto_hardware"),
            (today, "morning", farmers[2].id, "buffalo", 15.2, 7.1, 9.2, 29.2, "manual"),
            (today, "morning", farmers[3].id, "cow", 21.8, 4.5, 8.6, 28.2, "auto_hardware"),
            (yesterday, "evening", farmers[0].id, "buffalo", 16.0, 6.9, 9.0, 28.8, "auto_hardware"),
            (yesterday, "evening", farmers[1].id, "cow", 22.5, 4.3, 8.4, 27.8, "manual"),
            (yesterday, "morning", farmers[4].id, "mix", 14.0, 5.4, 8.7, 28.4, "manual"),
        ]
        db.flush()
        for c_date, shift, f_id, m_type, litres, fat, snf, clr, mode in sample_entries:
            rate, _ = calculate_milk_rate(db, m_type, fat, snf)
            db.add(
                MilkCollection(
                    collection_date=c_date,
                    shift=shift,
                    farmer_id=f_id,
                    milk_type=m_type,
                    litres=litres,
                    fat=fat,
                    snf=snf,
                    clr=clr,
                    rate_per_litre=rate,
                    total_amount=round(litres * rate, 2),
                    entry_mode=mode,
                )
            )

        db.add_all(
            [
                LocalSale(
                    sale_date=today,
                    shift="morning",
                    customer_name="Amul Parlour Retail",
                    milk_type="cow",
                    litres=12.0,
                    rate_per_litre=52.0,
                    total_amount=624.0,
                    payment_status="paid",
                    notes="Daily counter sale",
                ),
                LocalSale(
                    sale_date=today,
                    shift="morning",
                    customer_name="Raghav Tea Stall",
                    milk_type="buffalo",
                    litres=8.0,
                    rate_per_litre=66.0,
                    total_amount=528.0,
                    payment_status="credit",
                    notes="Weekly settlement",
                ),
            ]
        )

        db.add(
            FarmerTransaction(
                tx_date=yesterday,
                farmer_id=farmers[0].id,
                tx_type="feed_deduction",
                amount=1250.0,
                payment_mode="cash",
                remarks="Amul Dan Cattle Feed 50kg bag",
            )
        )

    db.commit()
