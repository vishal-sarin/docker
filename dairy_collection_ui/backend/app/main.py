from contextlib import asynccontextmanager
from datetime import date
from typing import Optional
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.database import Base, SessionLocal, engine, get_db
from app.models import (
    DairySettings,
    Farmer,
    FarmerTransaction,
    LocalSale,
    MilkCollection,
    RateConfig,
    RateMatrix,
)
from app.schemas import (
    BillingSummaryItem,
    CollectionCreate,
    CollectionOut,
    FarmerCreate,
    FarmerOut,
    FarmerTransactionCreate,
    FarmerTransactionOut,
    FarmerUpdate,
    LocalSaleCreate,
    LocalSaleOut,
    RateCalcRequest,
    RateCalcResponse,
    RateConfigOut,
    RateConfigUpdate,
    RateMatrixBulkUpdate,
    RateMatrixCell,
    SettingsOut,
    SettingsUpdate,
)
from app.services import calculate_milk_rate, compute_snf_from_clr, seed_initial_data

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_initial_data(db)
    yield


app = FastAPI(
    title="AMCS Dairy Collection API",
    description="Automatic Milk Collection Software (Hindi / Gujarati / English)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _collection_to_out(c: MilkCollection) -> CollectionOut:
    return CollectionOut(
        id=c.id,
        collection_date=c.collection_date,
        shift=c.shift,
        farmer_id=c.farmer_id,
        farmer_code=c.farmer.code if c.farmer else "",
        farmer_name=c.farmer.name if c.farmer else "",
        milk_type=c.milk_type,
        litres=float(c.litres),
        fat=float(c.fat),
        snf=float(c.snf),
        clr=float(c.clr) if c.clr is not None else None,
        rate_per_litre=float(c.rate_per_litre),
        total_amount=float(c.total_amount),
        entry_mode=c.entry_mode,
        created_at=c.created_at,
    )


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "amcs-dairy-backend"}


@app.get("/api/dashboard")
def get_dashboard(
    target_date: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
):
    d = target_date or date.today()
    today_rows = (
        db.query(MilkCollection)
        .options(joinedload(MilkCollection.farmer))
        .filter(MilkCollection.collection_date == d)
        .order_by(MilkCollection.id.desc())
        .all()
    )

    total_litres = sum(float(r.litres) for r in today_rows)
    total_amount = sum(float(r.total_amount) for r in today_rows)
    avg_fat = (
        round(sum(float(r.fat) * float(r.litres) for r in today_rows) / total_litres, 2)
        if total_litres > 0
        else 0.0
    )
    avg_snf = (
        round(sum(float(r.snf) * float(r.litres) for r in today_rows) / total_litres, 2)
        if total_litres > 0
        else 0.0
    )

    morning_litres = sum(float(r.litres) for r in today_rows if r.shift == "morning")
    evening_litres = sum(float(r.litres) for r in today_rows if r.shift == "evening")
    cow_litres = sum(float(r.litres) for r in today_rows if r.milk_type == "cow")
    buffalo_litres = sum(float(r.litres) for r in today_rows if r.milk_type == "buffalo")
    mix_litres = sum(float(r.litres) for r in today_rows if r.milk_type == "mix")

    active_farmers = db.query(Farmer).filter(Farmer.is_active.is_(True)).count()
    today_sales_rows = db.query(LocalSale).filter(LocalSale.sale_date == d).all()
    local_sales_litres = sum(float(s.litres) for s in today_sales_rows)
    local_sales_amount = sum(float(s.total_amount) for s in today_sales_rows)

    return {
        "date": d.isoformat(),
        "total_litres": round(total_litres, 2),
        "total_amount": round(total_amount, 2),
        "avg_fat": avg_fat,
        "avg_snf": avg_snf,
        "morning_litres": round(morning_litres, 2),
        "evening_litres": round(evening_litres, 2),
        "cow_litres": round(cow_litres, 2),
        "buffalo_litres": round(buffalo_litres, 2),
        "mix_litres": round(mix_litres, 2),
        "active_farmers": active_farmers,
        "collection_count": len(today_rows),
        "local_sales_litres": round(local_sales_litres, 2),
        "local_sales_amount": round(local_sales_amount, 2),
        "recent_collections": [_collection_to_out(r) for r in today_rows[:8]],
    }


# ---------------- Farmers ----------------
@app.get("/api/farmers", response_model=list[FarmerOut])
def list_farmers(
    search: Optional[str] = None,
    active_only: bool = False,
    db: Session = Depends(get_db),
):
    q = db.query(Farmer)
    if active_only:
        q = q.filter(Farmer.is_active.is_(True))
    if search:
        like = f"%{search.strip()}%"
        q = q.filter((Farmer.code.ilike(like)) | (Farmer.name.ilike(like)) | (Farmer.village.ilike(like)))
    return q.order_by(Farmer.code.asc()).all()


@app.post("/api/farmers", response_model=FarmerOut, status_code=201)
def create_farmer(payload: FarmerCreate, db: Session = Depends(get_db)):
    if db.query(Farmer).filter(Farmer.code == payload.code).first():
        raise HTTPException(status_code=400, detail="Farmer code already exists")
    farmer = Farmer(**payload.model_dump())
    db.add(farmer)
    db.commit()
    db.refresh(farmer)
    return farmer


@app.put("/api/farmers/{farmer_id}", response_model=FarmerOut)
def update_farmer(farmer_id: int, payload: FarmerUpdate, db: Session = Depends(get_db)):
    farmer = db.query(Farmer).filter(Farmer.id == farmer_id).first()
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(farmer, k, v)
    db.commit()
    db.refresh(farmer)
    return farmer


@app.delete("/api/farmers/{farmer_id}")
def delete_farmer(farmer_id: int, db: Session = Depends(get_db)):
    farmer = db.query(Farmer).filter(Farmer.id == farmer_id).first()
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    has_collections = (
        db.query(MilkCollection).filter(MilkCollection.farmer_id == farmer_id).first()
    )
    if has_collections:
        farmer.is_active = False
        db.commit()
        return {"status": "deactivated", "message": "Farmer has collections; marked inactive"}
    db.delete(farmer)
    db.commit()
    return {"status": "deleted"}


# ---------------- Collections ----------------
@app.get("/api/collections", response_model=list[CollectionOut])
def list_collections(
    collection_date: Optional[date] = None,
    shift: Optional[str] = None,
    farmer_id: Optional[int] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    q = db.query(MilkCollection).options(joinedload(MilkCollection.farmer))
    if collection_date:
        q = q.filter(MilkCollection.collection_date == collection_date)
    if shift:
        q = q.filter(MilkCollection.shift == shift)
    if farmer_id:
        q = q.filter(MilkCollection.farmer_id == farmer_id)
    if from_date:
        q = q.filter(MilkCollection.collection_date >= from_date)
    if to_date:
        q = q.filter(MilkCollection.collection_date <= to_date)
    rows = q.order_by(MilkCollection.collection_date.desc(), MilkCollection.id.desc()).all()
    return [_collection_to_out(r) for r in rows]


@app.post("/api/collections", response_model=CollectionOut, status_code=201)
def create_collection(payload: CollectionCreate, db: Session = Depends(get_db)):
    farmer = db.query(Farmer).filter(Farmer.id == payload.farmer_id).first()
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    rate, _ = calculate_milk_rate(db, payload.milk_type, payload.fat, payload.snf)
    total_amount = round(payload.litres * rate, 2)

    entry = MilkCollection(
        collection_date=payload.collection_date,
        shift=payload.shift,
        farmer_id=payload.farmer_id,
        milk_type=payload.milk_type,
        litres=payload.litres,
        fat=payload.fat,
        snf=payload.snf,
        clr=payload.clr,
        rate_per_litre=rate,
        total_amount=total_amount,
        entry_mode=payload.entry_mode,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    entry.farmer = farmer
    return _collection_to_out(entry)


@app.delete("/api/collections/{collection_id}")
def delete_collection(collection_id: int, db: Session = Depends(get_db)):
    entry = db.query(MilkCollection).filter(MilkCollection.id == collection_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Collection entry not found")
    db.delete(entry)
    db.commit()
    return {"status": "deleted"}


# ---------------- Rate Chart & Calculator ----------------
@app.get("/api/rates/configs", response_model=list[RateConfigOut])
def get_rate_configs(db: Session = Depends(get_db)):
    return db.query(RateConfig).order_by(RateConfig.id.asc()).all()


@app.put("/api/rates/configs/{milk_type}", response_model=RateConfigOut)
def update_rate_config(
    milk_type: str, payload: RateConfigUpdate, db: Session = Depends(get_db)
):
    cfg = db.query(RateConfig).filter(RateConfig.milk_type == milk_type).first()
    if not cfg:
        raise HTTPException(status_code=404, detail="Rate config not found")
    for k, v in payload.model_dump().items():
        setattr(cfg, k, v)
    db.commit()
    db.refresh(cfg)
    return cfg


@app.post("/api/rates/calculate", response_model=RateCalcResponse)
def calculate_rate_endpoint(payload: RateCalcRequest, db: Session = Depends(get_db)):
    dairy_cfg = db.query(DairySettings).first()
    snf_val = payload.snf
    if snf_val is None and payload.clr is not None:
        snf_val = compute_snf_from_clr(payload.clr, payload.fat, dairy_cfg)
    if snf_val is None:
        raise HTTPException(status_code=400, detail="Either SNF or CLR must be provided")

    rate, mode = calculate_milk_rate(db, payload.milk_type, payload.fat, snf_val)
    return RateCalcResponse(
        milk_type=payload.milk_type,
        fat=payload.fat,
        snf=snf_val,
        rate_per_litre=rate,
        total_amount=round(rate * payload.litres, 2),
        pricing_mode=mode,
    )


@app.get("/api/rates/matrix/{milk_type}", response_model=list[RateMatrixCell])
def get_rate_matrix(milk_type: str, db: Session = Depends(get_db)):
    rows = (
        db.query(RateMatrix)
        .filter(RateMatrix.milk_type == milk_type)
        .order_by(RateMatrix.fat.asc(), RateMatrix.snf.asc())
        .all()
    )
    return [
        RateMatrixCell(
            fat=float(r.fat), snf=float(r.snf), rate_per_litre=float(r.rate_per_litre)
        )
        for r in rows
    ]


@app.put("/api/rates/matrix")
def upsert_rate_matrix(payload: RateMatrixBulkUpdate, db: Session = Depends(get_db)):
    db.query(RateMatrix).filter(RateMatrix.milk_type == payload.milk_type).delete()
    for c in payload.cells:
        db.add(
            RateMatrix(
                milk_type=payload.milk_type,
                fat=round(c.fat, 1),
                snf=round(c.snf, 1),
                rate_per_litre=round(c.rate_per_litre, 2),
            )
        )
    db.commit()
    return {"status": "updated", "count": len(payload.cells)}


# ---------------- Local Sales ----------------
@app.get("/api/sales", response_model=list[LocalSaleOut])
def list_local_sales(
    sale_date: Optional[date] = None, db: Session = Depends(get_db)
):
    q = db.query(LocalSale)
    if sale_date:
        q = q.filter(LocalSale.sale_date == sale_date)
    return q.order_by(LocalSale.sale_date.desc(), LocalSale.id.desc()).all()


@app.post("/api/sales", response_model=LocalSaleOut, status_code=201)
def create_local_sale(payload: LocalSaleCreate, db: Session = Depends(get_db)):
    total = round(payload.litres * payload.rate_per_litre, 2)
    sale = LocalSale(**payload.model_dump(), total_amount=total)
    db.add(sale)
    db.commit()
    db.refresh(sale)
    return sale


@app.delete("/api/sales/{sale_id}")
def delete_local_sale(sale_id: int, db: Session = Depends(get_db)):
    sale = db.query(LocalSale).filter(LocalSale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    db.delete(sale)
    db.commit()
    return {"status": "deleted"}


# ---------------- Billing & Farmer Transactions ----------------
@app.get("/api/billing/summary", response_model=list[BillingSummaryItem])
def get_billing_summary(
    from_date: date, to_date: date, db: Session = Depends(get_db)
):
    farmers = db.query(Farmer).order_by(Farmer.code.asc()).all()
    collections = (
        db.query(MilkCollection)
        .filter(
            MilkCollection.collection_date >= from_date,
            MilkCollection.collection_date <= to_date,
        )
        .all()
    )
    txs = (
        db.query(FarmerTransaction)
        .filter(
            FarmerTransaction.tx_date >= from_date,
            FarmerTransaction.tx_date <= to_date,
        )
        .all()
    )

    col_by_farmer: dict[int, list[MilkCollection]] = {}
    for c in collections:
        col_by_farmer.setdefault(c.farmer_id, []).append(c)

    tx_by_farmer: dict[int, list[FarmerTransaction]] = {}
    for t in txs:
        tx_by_farmer.setdefault(t.farmer_id, []).append(t)

    result: list[BillingSummaryItem] = []
    for f in farmers:
        f_cols = col_by_farmer.get(f.id, [])
        f_txs = tx_by_farmer.get(f.id, [])
        tot_l = sum(float(c.litres) for c in f_cols)
        gross = sum(float(c.total_amount) for c in f_cols)
        avg_fat = (
            round(sum(float(c.fat) * float(c.litres) for c in f_cols) / tot_l, 2)
            if tot_l > 0
            else 0.0
        )
        avg_snf = (
            round(sum(float(c.snf) * float(c.litres) for c in f_cols) / tot_l, 2)
            if tot_l > 0
            else 0.0
        )
        bonuses = sum(float(t.amount) for t in f_txs if t.tx_type == "bonus")
        deductions = sum(
            float(t.amount)
            for t in f_txs
            if t.tx_type in ("advance", "feed_deduction")
        )
        payouts = sum(float(t.amount) for t in f_txs if t.tx_type == "payout")
        net = round(float(f.opening_balance) + gross + bonuses - deductions - payouts, 2)

        result.append(
            BillingSummaryItem(
                farmer_id=f.id,
                farmer_code=f.code,
                farmer_name=f.name,
                phone=f.phone,
                total_litres=round(tot_l, 2),
                avg_fat=avg_fat,
                avg_snf=avg_snf,
                gross_milk_amount=round(gross, 2),
                bonuses=round(bonuses, 2),
                deductions_and_advances=round(deductions, 2),
                payouts_made=round(payouts, 2),
                net_payable=net,
            )
        )
    return result


@app.get("/api/transactions", response_model=list[FarmerTransactionOut])
def list_transactions(
    farmer_id: Optional[int] = None, db: Session = Depends(get_db)
):
    q = db.query(FarmerTransaction).options(joinedload(FarmerTransaction.farmer))
    if farmer_id:
        q = q.filter(FarmerTransaction.farmer_id == farmer_id)
    rows = q.order_by(FarmerTransaction.tx_date.desc(), FarmerTransaction.id.desc()).all()
    return [
        FarmerTransactionOut(
            id=t.id,
            tx_date=t.tx_date,
            farmer_id=t.farmer_id,
            farmer_code=t.farmer.code if t.farmer else "",
            farmer_name=t.farmer.name if t.farmer else "",
            tx_type=t.tx_type,
            amount=float(t.amount),
            payment_mode=t.payment_mode,
            remarks=t.remarks,
            created_at=t.created_at,
        )
        for t in rows
    ]


@app.post("/api/transactions", response_model=FarmerTransactionOut, status_code=201)
def create_transaction(payload: FarmerTransactionCreate, db: Session = Depends(get_db)):
    farmer = db.query(Farmer).filter(Farmer.id == payload.farmer_id).first()
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    tx = FarmerTransaction(**payload.model_dump())
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return FarmerTransactionOut(
        id=tx.id,
        tx_date=tx.tx_date,
        farmer_id=tx.farmer_id,
        farmer_code=farmer.code,
        farmer_name=farmer.name,
        tx_type=tx.tx_type,
        amount=float(tx.amount),
        payment_mode=tx.payment_mode,
        remarks=tx.remarks,
        created_at=tx.created_at,
    )


# ---------------- Reports ----------------
@app.get("/api/reports/period")
def get_period_report(from_date: date, to_date: date, db: Session = Depends(get_db)):
    cols = (
        db.query(MilkCollection)
        .filter(
            MilkCollection.collection_date >= from_date,
            MilkCollection.collection_date <= to_date,
        )
        .all()
    )
    sales = (
        db.query(LocalSale)
        .filter(LocalSale.sale_date >= from_date, LocalSale.sale_date <= to_date)
        .all()
    )

    by_date: dict[str, dict] = {}
    for c in cols:
        key = c.collection_date.isoformat()
        bucket = by_date.setdefault(
            key,
            {
                "date": key,
                "morning_litres": 0.0,
                "evening_litres": 0.0,
                "total_litres": 0.0,
                "purchase_amount": 0.0,
                "sales_litres": 0.0,
                "sales_amount": 0.0,
            },
        )
        l = float(c.litres)
        if c.shift == "morning":
            bucket["morning_litres"] = round(bucket["morning_litres"] + l, 2)
        else:
            bucket["evening_litres"] = round(bucket["evening_litres"] + l, 2)
        bucket["total_litres"] = round(bucket["total_litres"] + l, 2)
        bucket["purchase_amount"] = round(bucket["purchase_amount"] + float(c.total_amount), 2)

    for s in sales:
        key = s.sale_date.isoformat()
        bucket = by_date.setdefault(
            key,
            {
                "date": key,
                "morning_litres": 0.0,
                "evening_litres": 0.0,
                "total_litres": 0.0,
                "purchase_amount": 0.0,
                "sales_litres": 0.0,
                "sales_amount": 0.0,
            },
        )
        bucket["sales_litres"] = round(bucket["sales_litres"] + float(s.litres), 2)
        bucket["sales_amount"] = round(bucket["sales_amount"] + float(s.total_amount), 2)

    rows = sorted(by_date.values(), key=lambda x: x["date"], reverse=True)
    return {
        "from_date": from_date.isoformat(),
        "to_date": to_date.isoformat(),
        "total_purchase_litres": round(sum(float(c.litres) for c in cols), 2),
        "total_purchase_amount": round(sum(float(c.total_amount) for c in cols), 2),
        "total_sales_litres": round(sum(float(s.litres) for s in sales), 2),
        "total_sales_amount": round(sum(float(s.total_amount) for s in sales), 2),
        "daily_breakdown": rows,
    }


# ---------------- Settings ----------------
@app.get("/api/settings", response_model=SettingsOut)
def get_dairy_settings(db: Session = Depends(get_db)):
    cfg = db.query(DairySettings).first()
    if not cfg:
        cfg = DairySettings()
        db.add(cfg)
        db.commit()
        db.refresh(cfg)
    return cfg


@app.put("/api/settings", response_model=SettingsOut)
def update_dairy_settings(payload: SettingsUpdate, db: Session = Depends(get_db)):
    cfg = db.query(DairySettings).first()
    if not cfg:
        cfg = DairySettings(**payload.model_dump())
        db.add(cfg)
    else:
        for k, v in payload.model_dump().items():
            setattr(cfg, k, v)
    db.commit()
    db.refresh(cfg)
    return cfg
