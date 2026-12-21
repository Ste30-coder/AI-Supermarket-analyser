from contextlib import asynccontextmanager
from pathlib import Path
import math
import json
import sqlite3
from typing import Any

import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from ingest import DB_PATH, ingest_data, load_demo_cross_floor_pairs
from clustering import train_customer_groups

BASKET_PAIRS = """
    SELECT *, 0 AS is_synthetic_demo FROM basket_combos
    UNION ALL
    SELECT *, 1 AS is_synthetic_demo FROM demo_cross_floor_pairs
"""


def clean_value(value: Any) -> Any:
    if value is None or (isinstance(value, float) and (math.isnan(value) or math.isinf(value))):
        return None
    if hasattr(value, "item"):
        return value.item()
    return value


def records(frame: pd.DataFrame) -> list[dict[str, Any]]:
    return [{str(key): clean_value(value) for key, value in row.items()} for row in frame.to_dict("records")]


def read_frame(query: str, params: tuple[Any, ...] = ()) -> pd.DataFrame:
    with sqlite3.connect(DB_PATH) as connection:
        return pd.read_sql_query(query, connection, params=params)


@asynccontextmanager
async def lifespan(_: FastAPI):
    if not Path(DB_PATH).exists():
        ingest_data()
    load_demo_cross_floor_pairs()
    train_customer_groups()
    yield


app = FastAPI(title="RetailPulse AI", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/overview")
def overview() -> dict[str, Any]:
    overdue = read_frame("SELECT COUNT(*) AS value FROM customer_behavior WHERE risk_segment = ?", ("Overdue Regular (Quick-Commerce Risk)",)).iloc[0, 0]
    kpis = read_frame("SELECT AVG(floor1_penetration_pct) AS floor_avg, AVG(median_basket_value) AS basket_avg FROM channel_trends").iloc[0]
    alerts = read_frame("SELECT COUNT(*) AS value FROM sku_dips WHERE dip_pct <= -25 AND rolling_30 >= 5").iloc[0, 0]
    skus = read_frame('SELECT DISTINCT CAST(StockCode AS TEXT) AS StockCode, product_name FROM sku_dips ORDER BY product_name')
    worst = read_frame('SELECT CAST(StockCode AS TEXT) AS StockCode, Date, actual_qty, ai_forecast_qty, rolling_30, dip_pct, product_name FROM sku_dips WHERE dip_pct <= -25 AND rolling_30 >= 5 ORDER BY dip_pct ASC LIMIT 10')
    return {
        "overdue_regular_count": int(overdue),
        "avg_floor1_penetration_pct": round(float(kpis["floor_avg"]), 1),
        "overall_median_basket": round(float(kpis["basket_avg"]), 2),
        "active_sku_dip_alerts": int(alerts),
        "available_skus": records(skus),
        "worst_sku_dips": records(worst),
    }


@app.get("/api/sku-series")
def sku_series(stock_code: str = Query(..., min_length=1)) -> dict[str, Any]:
    frame = read_frame('SELECT Date, actual_qty, ai_forecast_qty, rolling_30, dip_pct FROM sku_dips WHERE CAST(StockCode AS TEXT) = ? ORDER BY Date', (stock_code,))
    if frame.empty:
        raise HTTPException(status_code=404, detail="SKU not found")
    return {"stock_code": stock_code, "series": records(frame)}


@app.get("/api/quick-commerce")
def quick_commerce() -> dict[str, Any]:
    trend = read_frame("SELECT Date, quick_bill_7d_avg, quick_bill_30d_avg, total_bills FROM channel_trends ORDER BY Date")
    customers = read_frame('SELECT CAST("Customer ID" AS TEXT) AS "Customer ID", monetary, frequency, avg_visit_gap_days, recency_days, return_probability FROM customer_behavior WHERE risk_segment = ? ORDER BY monetary DESC LIMIT 50', ("Overdue Regular (Quick-Commerce Risk)",))
    return {"trend": records(trend), "customers": records(customers)}


@app.get("/api/customer-groups")
def customer_groups() -> dict[str, Any]:
    model = read_frame("SELECT payload FROM customer_group_model")
    return json.loads(model.iloc[0, 0])


@app.get("/api/customer-groups/{group_id}/customers")
def customer_group_members(group_id: int, offset: int = Query(0, ge=0)) -> dict[str, Any]:
    groups = customer_groups()["groups"]
    group = next((item for item in groups if item["id"] == group_id), None)
    if group is None:
        raise HTTPException(status_code=404, detail="Customer group not found")
    customers = read_frame("""
        SELECT m.customer_id AS "Customer ID", c.recency_days, c.frequency, c.monetary,
               c.avg_visit_gap_days, c.return_probability
        FROM customer_group_members m
        JOIN customer_behavior c ON CAST(c."Customer ID" AS TEXT) = m.customer_id
        WHERE m.group_id = ?
        ORDER BY c.monetary DESC, m.customer_id
        LIMIT 20 OFFSET ?
    """, (group_id, offset))
    return {"customers": records(customers), "total": group["count"]}




@app.get("/api/floor-booster")
def floor_booster() -> dict[str, Any]:
    trend = read_frame("SELECT Date, floor1_penetration_pct FROM channel_trends ORDER BY Date")
    rules = read_frame(f"""
        SELECT * FROM ({BASKET_PAIRS})
        WHERE is_cross_floor_pull IN (1, '1', 'True', 'true')
        ORDER BY lift_score DESC
    """)
    return {"trend": records(trend), "cross_floor_rules": records(rules)}


@app.get("/api/basket-expander")
def basket_expander() -> dict[str, Any]:
    combos = read_frame(f"SELECT * FROM ({BASKET_PAIRS}) ORDER BY lift_score DESC")
    values = read_frame("SELECT median_basket_value FROM channel_trends")["median_basket_value"].dropna()
    return {
        "combos": records(combos),
        "basket_percentiles": {
            "p25": round(float(values.quantile(0.25)), 2),
            "median": round(float(values.median()), 2),
            "p75": round(float(values.quantile(0.75)), 2),
        },
    }

