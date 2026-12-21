"""Train reproducible customer groups from the Phase 1 customer records."""
import json
import sqlite3
from contextlib import closing

import numpy as np
import pandas as pd

from ingest import DB_PATH, ingest_data

FEATURES = ["recency_days", "frequency", "monetary"]


def fit(points, count, seed):
    rng = np.random.default_rng(seed)
    centers = points[rng.choice(len(points), count, replace=False)]
    for _ in range(100):
        labels = ((points[:, None] - centers) ** 2).sum(axis=2).argmin(axis=1)
        if len(np.unique(labels)) != count:
            return None
        updated = np.array([points[labels == index].mean(axis=0) for index in range(count)])
        if np.allclose(updated, centers):
            break
        centers = updated
    return labels


def train_customer_groups(db_path=DB_PATH):
    with closing(sqlite3.connect(db_path)) as db:
        customers = pd.read_sql_query(
            'SELECT "Customer ID" AS customer_id, recency_days, frequency, monetary '
            'FROM customer_behavior ORDER BY "Customer ID", rowid', db,
        )
        valid = customers.dropna().drop_duplicates("customer_id", keep=False)
        values = valid[FEATURES].to_numpy(dtype=float)
        eligible = np.isfinite(values).all(axis=1) & (values >= 0).all(axis=1)
        valid = valid.loc[eligible]
        points = np.log1p(values[eligible])
        scale = points.std(axis=0) if len(points) else np.ones(3)
        if len(points):
            points = (points - points.mean(axis=0)) / np.where(scale > 0, scale, 1)

        sample = np.random.default_rng(42).choice(len(points), min(600, len(points)), replace=False)
        sample_points = points[sample]
        distances = np.linalg.norm(sample_points[:, None] - sample_points, axis=2)
        candidates = []
        for count in range(2, min(6, len(points) - 1) + 1):
            runs = []
            for seed in (42, 71, 109):
                labels = fit(points, count, seed)
                if labels is None or np.bincount(labels).min() < max(2, len(points) * .03):
                    continue
                subset = labels[sample]
                masks = subset[:, None] == np.arange(count)
                totals = masks.sum(axis=0)
                own = masks[np.arange(len(sample)), subset]
                means = distances @ masks / np.maximum(totals - masks, 1)
                within = means[np.arange(len(sample)), subset]
                other = np.where(masks | (totals == 0), np.inf, means).min(axis=1)
                usable = own & (totals[subset] > 1) & np.isfinite(other)
                if not usable.any():
                    continue
                score = np.mean((other[usable] - within[usable]) / np.maximum(
                    np.maximum(other[usable], within[usable]), 1e-9
                ))
                runs.append((float(score), labels))
            if len(runs) >= 2:
                best_score, best_labels = max(runs, key=lambda run: run[0])
                reference = best_labels[sample]
                stability = np.mean([
                    np.mean((reference[:, None] == reference) == (labels[sample, None] == labels[sample]))
                    for _, labels in runs if labels is not best_labels
                ])
                candidates.append((best_score - .3 * (1 - stability), best_score, float(stability), best_labels))

        summaries, assignments = [], []
        separation, agreement = None, None
        if candidates:
            _, separation, agreement, labels = max(candidates, key=lambda candidate: candidate[0])
            typical = valid[FEATURES].median()
            for group_id, (_, group) in enumerate(sorted(
                valid.groupby(labels), key=lambda pair: -len(pair[1])
            ), start=1):
                recency, frequency, spend = group[FEATURES].median()
                if recency > typical.recency_days and frequency >= typical.frequency:
                    label, action = "Past regulars with longer gaps", "Review which shoppers are overdue and consider a follow-up."
                elif recency <= typical.recency_days and frequency > typical.frequency:
                    label, action = "Recent frequent shoppers", "Consider a loyalty benefit for repeat visits."
                elif recency > typical.recency_days:
                    label, action = "Less recent occasional shoppers", "Consider a next-visit offer."
                else:
                    label, action = "Recent occasional shoppers", "Test a reason to visit again sooner."
                summaries.append(dict(
                    id=group_id, label=label, action=action, count=len(group),
                    recency=float(recency), frequency=float(frequency), spend=float(spend),
                ))
                assignments.extend((str(customer_id), group_id) for customer_id in group.customer_id)

        result = dict(groups=summaries, assigned=len(assignments), excluded=len(customers)-len(valid),
                      eligible=len(valid), silhouette=separation, seed_agreement=agreement)
        with db:
            db.execute("CREATE TABLE IF NOT EXISTS customer_group_model (payload TEXT NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS customer_group_members (customer_id TEXT PRIMARY KEY, group_id INTEGER NOT NULL)")
            db.execute("CREATE INDEX IF NOT EXISTS idx_customer_group ON customer_group_members (group_id)")
            db.execute("DELETE FROM customer_group_model")
            db.execute("DELETE FROM customer_group_members")
            db.execute("INSERT INTO customer_group_model VALUES (?)", (json.dumps(result),))
            db.executemany("INSERT INTO customer_group_members VALUES (?, ?)", assignments)
        return result


if __name__ == "__main__":
    if not DB_PATH.exists():
        ingest_data()
    print(json.dumps(train_customer_groups(), indent=2))
