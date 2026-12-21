from pathlib import Path
import sqlite3
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR.parent / "ml_artifacts"
DB_PATH = BASE_DIR / "retailpulse.db"

TABLES = {
    "channel_trends": "store_floor_and_channel_trends.csv",
    "customer_behavior": "customer_churn_and_behavior.csv",
    "basket_combos": "basket_combos_and_floor_triggers.csv",
    "sku_dips": "sku_demand_and_dip_radar.csv",
}


def ingest_data(db_path: Path = DB_PATH) -> dict[str, int]:
    """Load the precomputed retail intelligence artifacts into SQLite."""
    missing = [name for name in TABLES.values() if not (ARTIFACTS_DIR / name).exists()]
    if missing:
        raise FileNotFoundError(f"Missing ML artifacts: {', '.join(missing)}")

    counts: dict[str, int] = {}
    with sqlite3.connect(db_path) as connection:
        for table, filename in TABLES.items():
            frame = pd.read_csv(ARTIFACTS_DIR / filename)
            frame.to_sql(table, connection, if_exists="replace", index=False)
            counts[table] = len(frame)
        connection.execute("CREATE INDEX IF NOT EXISTS idx_sku_stock_date ON sku_dips (StockCode, Date)")
        connection.execute("CREATE INDEX IF NOT EXISTS idx_customer_risk ON customer_behavior (risk_segment)")
    return counts


def load_demo_cross_floor_pairs(db_path: Path = DB_PATH) -> None:
    """Load synthetic pairs into their own table without changing the source artifacts."""
    frame = pd.read_csv(BASE_DIR / "demo_cross_floor_pairs.csv")
    with sqlite3.connect(db_path) as connection:
        frame.to_sql("demo_cross_floor_pairs", connection, if_exists="replace", index=False)


if __name__ == "__main__":
    print(ingest_data())
    load_demo_cross_floor_pairs()

