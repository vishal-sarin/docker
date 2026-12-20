import os
import sys
from datetime import date

os.environ["DATABASE_URL"] = "sqlite:///./test_amcs.db"
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.main import app


def test_full_amcs_flow():
    if os.path.exists("test_amcs.db"):
        os.remove("test_amcs.db")

    with TestClient(app) as client:
        # 1. Health check
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"

        # 2. Seeded farmers & dashboard
        res = client.get("/api/farmers")
        assert res.status_code == 200
        farmers = res.json()
        assert len(farmers) >= 5

        res = client.get("/api/dashboard")
        assert res.status_code == 200
        dash = res.json()
        assert dash["total_litres"] > 0

        # 3. Create new farmer
        res = client.post(
            "/api/farmers",
            json={
                "code": "199",
                "name": "Test Farmer",
                "phone": "9999988888",
                "village": "Anand",
                "default_milk_type": "cow",
            },
        )
        assert res.status_code == 201
        farmer_id = res.json()["id"]

        # 4. Calculate rate with CLR
        res = client.post(
            "/api/rates/calculate",
            json={"milk_type": "cow", "fat": 4.5, "clr": 28.0, "litres": 10.0},
        )
        assert res.status_code == 200
        calc = res.json()
        assert calc["snf"] == 8.31  # 28*0.25 + 4.5*0.21 + 0.36
        assert calc["rate_per_litre"] > 0

        # 5. Record milk collection
        today = date.today().isoformat()
        res = client.post(
            "/api/collections",
            json={
                "collection_date": today,
                "shift": "evening",
                "farmer_id": farmer_id,
                "milk_type": "cow",
                "litres": 10.0,
                "fat": 4.5,
                "snf": 8.31,
                "clr": 28.0,
                "entry_mode": "manual",
            },
        )
        assert res.status_code == 201
        col = res.json()
        assert col["farmer_code"] == "199"
        assert col["total_amount"] > 0

        # 6. Billing summary
        res = client.get(f"/api/billing/summary?from_date={today}&to_date={today}")
        assert res.status_code == 200
        summary = res.json()
        row = next(r for r in summary if r["farmer_id"] == farmer_id)
        assert row["total_litres"] == 10.0
        assert row["net_payable"] == col["total_amount"]

    if os.path.exists("test_amcs.db"):
        os.remove("test_amcs.db")
