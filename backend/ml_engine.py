import math
import statistics
from collections import defaultdict
from datetime import datetime
from sqlalchemy.orm import Session
import models

try:
    import numpy as np
    import pandas as pd
    from sklearn.linear_model import LinearRegression
    from sklearn.cluster import KMeans
    from sklearn.ensemble import IsolationForest
    HAS_SKLEARN = True
except ImportError:
    HAS_SKLEARN = False


def _ols_predict_and_r2(xs: list[float], ys: list[float], future_xs: list[float]) -> tuple[list[float], float]:
    """Compute pure-Python ordinary least squares linear predictions and R^2 score."""
    n = len(xs)
    if n < 2:
        mean_y = ys[0] if ys else 0.0
        return [max(0.0, mean_y) for _ in future_xs], 0.75

    x_mean = sum(xs) / n
    y_mean = sum(ys) / n
    denom = sum((x - x_mean) ** 2 for x in xs)
    if denom == 0:
        return [max(0.0, y_mean) for _ in future_xs], 0.75

    slope = sum((x - x_mean) * (y - y_mean) for x, y in zip(xs, ys)) / denom
    intercept = y_mean - slope * x_mean

    preds = [max(0.0, slope * fx + intercept) for fx in future_xs]

    ss_tot = sum((y - y_mean) ** 2 for y in ys)
    if ss_tot == 0:
        r2 = 0.75
    else:
        ss_res = sum((y - (slope * x + intercept)) ** 2 for x, y in zip(xs, ys))
        r2 = 1.0 - (ss_res / ss_tot)
    return preds, r2


def _cluster_velocity_pure(product_stats: list[dict]) -> dict[int, str]:
    """Group products into Slow, Medium, and Fast Moving buckets using normalized velocity quantiles."""
    if not product_stats:
        return {}

    total_all = sum(s["total_qty"] for s in product_stats)
    if len(product_stats) < 3 or total_all <= 0:
        result = {}
        for s in product_stats:
            qty = s["total_qty"]
            if qty > 50:
                result[s["product_id"]] = "Fast Moving"
            elif qty > 15:
                result[s["product_id"]] = "Medium Moving"
            else:
                result[s["product_id"]] = "Slow Moving"
        return result

    ranked = sorted(product_stats, key=lambda s: (s["total_qty"], s["total_rev"], s["avg_daily"]))
    n = len(ranked)
    slow_cut = max(1, n // 3)
    mid_cut = max(slow_cut + 1, (2 * n) // 3)

    result = {}
    for idx, item in enumerate(ranked):
        if idx < slow_cut:
            result[item["product_id"]] = "Slow Moving"
        elif idx < mid_cut:
            result[item["product_id"]] = "Medium Moving"
        else:
            result[item["product_id"]] = "Fast Moving"
    return result


def _train_and_forecast_pure(db: Session, products: list, sale_items: list) -> list[dict]:
    """Pure-Python demand forecasting implementation for lightweight serverless environments."""
    parsed_sales = []
    for prod_id, qty, total_price, created_at in sale_items:
        sale_date = (
            created_at.date()
            if isinstance(created_at, datetime)
            else datetime.strptime(str(created_at)[:10], "%Y-%m-%d").date()
        )
        parsed_sales.append((prod_id, float(qty), float(total_price), sale_date))

    min_date = min(s[3] for s in parsed_sales)
    max_date = max(s[3] for s in parsed_sales)
    total_days = max(1, (max_date - min_date).days + 1)

    sales_by_product: dict[int, list] = defaultdict(list)
    for item in parsed_sales:
        sales_by_product[item[0]].append(item)

    product_stats = []
    for p in products:
        p_sales = sales_by_product.get(p.id, [])
        total_qty = sum(s[1] for s in p_sales)
        total_rev = sum(s[2] for s in p_sales)
        avg_daily = total_qty / total_days if total_days > 0 else 0.0
        product_stats.append({
            "product_id": p.id,
            "total_qty": total_qty,
            "total_rev": total_rev,
            "order_count": float(len(p_sales)),
            "avg_daily": avg_daily,
        })

    cluster_dict = _cluster_velocity_pure(product_stats)

    pending_pos = (
        db.query(
            models.PurchaseOrderItem.product_id,
            models.PurchaseOrderItem.quantity_ordered,
            models.PurchaseOrderItem.quantity_received,
        )
        .join(models.PurchaseOrder, models.PurchaseOrderItem.po_id == models.PurchaseOrder.id)
        .filter(models.PurchaseOrder.status.in_(["PENDING", "ORDERED"]))
        .all()
    )
    pending_dict: dict[int, int] = {}
    for prod_id, ordered, received in pending_pos:
        pending_dict[prod_id] = pending_dict.get(prod_id, 0) + (ordered - received)

    forecast_results = []
    for p in products:
        p_sales = sales_by_product.get(p.id, [])
        total_sold = sum(s[1] for s in p_sales)

        if len(p_sales) >= 5:
            daily_totals: dict = defaultdict(float)
            for _, qty, _, sale_date in p_sales:
                daily_totals[sale_date] += qty

            sorted_days = sorted(daily_totals.items(), key=lambda kv: kv[0])
            xs = [float((d - min_date).days) for d, _ in sorted_days]
            ys = [q for _, q in sorted_days]

            future_30 = [float(total_days + i) for i in range(1, 31)]
            preds_30, r2 = _ols_predict_and_r2(xs, ys, future_30)

            pred_7 = sum(preds_30[:7])
            pred_15 = sum(preds_30[:15])
            pred_30 = sum(preds_30)
            avg_daily = total_sold / total_days
            confidence = min(0.95, max(0.65, r2)) if len(xs) > 2 else 0.75
            if math.isnan(confidence) or confidence < 0.5:
                confidence = 0.78
        else:
            avg_daily = total_sold / total_days if (p_sales and total_days > 0) else 0.1
            pred_7 = round(avg_daily * 7, 1)
            pred_15 = round(avg_daily * 15, 1)
            pred_30 = round(avg_daily * 30, 1)
            confidence = 0.70

        effective_daily = max(avg_daily, 0.05)
        days_remaining = min(365.0, round(p.available_quantity / effective_daily, 1))

        lead_time_days = 7
        safety_stock = max(p.minimum_stock, int(avg_daily * 7 * 1.5))
        pending_qty = pending_dict.get(p.id, 0)
        ideal_reorder = math.ceil((avg_daily * lead_time_days) + safety_stock - p.available_quantity - pending_qty)
        suggested_reorder = max(0, ideal_reorder)

        forecast_results.append({
            "product_id": p.id,
            "product_name": p.product_name,
            "part_number": p.part_number,
            "category": p.category.name if p.category else "Automotive Part",
            "current_stock": p.available_quantity,
            "avg_daily_sales": round(avg_daily, 2),
            "forecast_7d": round(pred_7, 1),
            "forecast_15d": round(pred_15, 1),
            "forecast_30d": round(pred_30, 1),
            "velocity_cluster": cluster_dict.get(p.id, "Medium Moving"),
            "days_of_stock_remaining": days_remaining,
            "suggested_reorder_qty": suggested_reorder,
            "confidence_score": round(confidence, 2),
        })

    return forecast_results


def train_and_forecast_demand(db: Session):
    """
    Forecast 7, 15, and 30 day demand from historical sales data.
    Uses scikit-learn when available and falls back to pure Python on lightweight serverless runtimes.
    """
    products = db.query(models.Product).all()
    if not products:
        return []

    sale_items = (
        db.query(
            models.SaleItem.product_id,
            models.SaleItem.quantity,
            models.SaleItem.total_price,
            models.Sale.created_at
        )
        .join(models.Sale, models.SaleItem.sale_id == models.Sale.id)
        .all()
    )

    if not sale_items:
        return [
            {
                "product_id": p.id,
                "product_name": p.product_name,
                "part_number": p.part_number,
                "category": p.category.name if p.category else "General",
                "current_stock": p.available_quantity,
                "avg_daily_sales": 0.0,
                "forecast_7d": 0.0,
                "forecast_15d": 0.0,
                "forecast_30d": 0.0,
                "velocity_cluster": "Slow Moving",
                "days_of_stock_remaining": 999.0,
                "suggested_reorder_qty": max(0, p.minimum_stock - p.available_quantity),
                "confidence_score": 0.70,
            }
            for p in products
        ]

    if not HAS_SKLEARN:
        return _train_and_forecast_pure(db, products, sale_items)

    df_sales = pd.DataFrame([
        {
            "product_id": s[0],
            "quantity": s[1],
            "total_price": s[2],
            "date": s[3].date() if isinstance(s[3], datetime) else datetime.strptime(str(s[3])[:10], "%Y-%m-%d").date()
        }
        for s in sale_items
    ])

    min_date = df_sales["date"].min()
    max_date = df_sales["date"].max()
    total_days = max(1, (max_date - min_date).days + 1)

    product_stats = []
    for p in products:
        p_sales = df_sales[df_sales["product_id"] == p.id]
        total_qty = p_sales["quantity"].sum() if not p_sales.empty else 0
        total_rev = p_sales["total_price"].sum() if not p_sales.empty else 0.0
        order_count = len(p_sales)
        avg_daily = total_qty / total_days if total_days > 0 else 0.0
        product_stats.append({
            "product_id": p.id,
            "total_qty": float(total_qty),
            "total_rev": float(total_rev),
            "order_count": float(order_count),
            "avg_daily": float(avg_daily)
        })

    df_stats = pd.DataFrame(product_stats)

    if len(df_stats) >= 3 and df_stats["total_qty"].sum() > 0:
        features = df_stats[["total_qty", "total_rev", "avg_daily"]].values
        norm_features = (features - features.min(axis=0)) / (features.max(axis=0) - features.min(axis=0) + 1e-6)
        kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
        clusters = kmeans.fit_predict(norm_features)

        cluster_means = [df_stats.iloc[clusters == i]["total_qty"].mean() for i in range(3)]
        ranked_clusters = np.argsort(cluster_means)

        label_map = {
            ranked_clusters[0]: "Slow Moving",
            ranked_clusters[1]: "Medium Moving",
            ranked_clusters[2]: "Fast Moving"
        }
        df_stats["cluster_label"] = [label_map[c] for c in clusters]
    else:
        def assign_cluster(qty):
            if qty > 50:
                return "Fast Moving"
            elif qty > 15:
                return "Medium Moving"
            return "Slow Moving"
        df_stats["cluster_label"] = df_stats["total_qty"].apply(assign_cluster)

    cluster_dict = dict(zip(df_stats["product_id"], df_stats["cluster_label"]))

    pending_pos = (
        db.query(
            models.PurchaseOrderItem.product_id,
            models.PurchaseOrderItem.quantity_ordered,
            models.PurchaseOrderItem.quantity_received
        )
        .join(models.PurchaseOrder, models.PurchaseOrderItem.po_id == models.PurchaseOrder.id)
        .filter(models.PurchaseOrder.status.in_(["PENDING", "ORDERED"]))
        .all()
    )
    pending_dict = {}
    for item in pending_pos:
        pending_dict[item[0]] = pending_dict.get(item[0], 0) + (item[1] - item[2])

    forecast_results = []

    for p in products:
        p_sales = df_sales[df_sales["product_id"] == p.id]

        if len(p_sales) >= 5:
            daily_series = p_sales.groupby("date")["quantity"].sum().reset_index()
            daily_series["day_num"] = (daily_series["date"] - min_date).apply(lambda d: d.days)

            X = daily_series[["day_num"]].values
            y = daily_series["quantity"].values

            reg = LinearRegression()
            reg.fit(X, y)

            future_days_7 = np.array([[total_days + i] for i in range(1, 8)])
            future_days_15 = np.array([[total_days + i] for i in range(1, 16)])
            future_days_30 = np.array([[total_days + i] for i in range(1, 31)])

            pred_7 = float(max(0, reg.predict(future_days_7).sum()))
            pred_15 = float(max(0, reg.predict(future_days_15).sum()))
            pred_30 = float(max(0, reg.predict(future_days_30).sum()))

            avg_daily = float(p_sales["quantity"].sum() / total_days)
            confidence = min(0.95, max(0.65, float(reg.score(X, y)) if len(X) > 2 else 0.75))
            if math.isnan(confidence) or confidence < 0.5:
                confidence = 0.78
        else:
            total_sold = float(p_sales["quantity"].sum()) if not p_sales.empty else 0.0
            avg_daily = total_sold / total_days if total_days > 0 else 0.1
            pred_7 = round(avg_daily * 7, 1)
            pred_15 = round(avg_daily * 15, 1)
            pred_30 = round(avg_daily * 30, 1)
            confidence = 0.70

        effective_daily = max(avg_daily, 0.05)
        days_remaining = round(p.available_quantity / effective_daily, 1)
        if days_remaining > 365:
            days_remaining = 365.0

        lead_time_days = 7
        safety_stock = max(p.minimum_stock, int(avg_daily * 7 * 1.5))
        pending_qty = pending_dict.get(p.id, 0)

        ideal_reorder = math.ceil((avg_daily * lead_time_days) + safety_stock - p.available_quantity - pending_qty)
        suggested_reorder = max(0, ideal_reorder)

        velocity = cluster_dict.get(p.id, "Medium Moving")

        forecast_results.append({
            "product_id": p.id,
            "product_name": p.product_name,
            "part_number": p.part_number,
            "category": p.category.name if p.category else "Automotive Part",
            "current_stock": p.available_quantity,
            "avg_daily_sales": round(avg_daily, 2),
            "forecast_7d": round(pred_7, 1),
            "forecast_15d": round(pred_15, 1),
            "forecast_30d": round(pred_30, 1),
            "velocity_cluster": velocity,
            "days_of_stock_remaining": days_remaining,
            "suggested_reorder_qty": suggested_reorder,
            "confidence_score": round(confidence, 2)
        })

    return forecast_results


def _detect_sales_anomalies_pure(sale_items: list) -> list[dict]:
    """Pure-Python statistical Z-score anomaly detection for daily sales."""
    daily_map: dict[tuple[str, int, str], int] = defaultdict(int)
    for prod_id, prod_name, qty, created_at in sale_items:
        date_str = str(created_at)[:10] if created_at else str(datetime.utcnow().date())
        daily_map[(date_str, prod_id, prod_name)] += int(qty)

    if len(daily_map) < 5:
        return []

    by_product: dict[int, list[int]] = defaultdict(list)
    for (_, prod_id, _), qty in daily_map.items():
        by_product[prod_id].append(qty)

    prod_stats: dict[int, tuple[float, float]] = {}
    for prod_id, qtys in by_product.items():
        mean = statistics.mean(qtys)
        std = statistics.stdev(qtys) if len(qtys) > 1 else 1.0
        prod_stats[prod_id] = (mean, std if std > 0 else 1.0)

    candidates = []
    for (date_str, prod_id, prod_name), qty in daily_map.items():
        mean, std = prod_stats[prod_id]
        z_score = abs(qty - mean) / std
        if z_score >= 1.5:
            is_spike = qty > mean
            candidates.append({
                "date": date_str,
                "product_id": int(prod_id),
                "product_name": str(prod_name),
                "quantity_sold": int(qty),
                "expected_range": f"{max(1, int(mean - std))} - {int(mean + std)} units",
                "deviation_score": round(z_score, 2),
                "anomaly_type": "Unusual Spike" if is_spike else "Unusual Drop",
                "alert_level": "High" if z_score > 2.5 else "Medium",
            })

    candidates.sort(key=lambda item: (item["date"], item["deviation_score"]), reverse=True)
    return candidates[:15]


def detect_sales_anomalies(db: Session):
    """
    Detect unusual sales spikes or volume drops using IsolationForest & statistical deviation.
    """
    sale_items = (
        db.query(
            models.SaleItem.product_id,
            models.Product.product_name,
            models.SaleItem.quantity,
            models.Sale.created_at
        )
        .join(models.Product, models.SaleItem.product_id == models.Product.id)
        .join(models.Sale, models.SaleItem.sale_id == models.Sale.id)
        .all()
    )

    if len(sale_items) < 10:
        return []

    if not HAS_SKLEARN:
        return _detect_sales_anomalies_pure(sale_items)

    df = pd.DataFrame([
        {
            "product_id": s[0],
            "product_name": s[1],
            "quantity": s[2],
            "date": str(s[3])[:10] if s[3] else str(datetime.utcnow().date())
        }
        for s in sale_items
    ])

    agg = df.groupby(["date", "product_id", "product_name"])["quantity"].sum().reset_index()

    if len(agg) < 5:
        return []

    iso = IsolationForest(contamination=0.08, random_state=42)
    agg["anomaly_score"] = iso.fit_predict(agg[["quantity"]])

    prod_stats = agg.groupby("product_id")["quantity"].agg(["mean", "std"]).fillna(1.0).reset_index()
    agg = agg.merge(prod_stats, on="product_id")

    anomalies = []
    anomaly_rows = agg[agg["anomaly_score"] == -1].sort_values(by="date", ascending=False)

    for _, row in anomaly_rows.head(15).iterrows():
        qty = int(row["quantity"])
        mean = float(row["mean"])
        std = float(row["std"])

        is_spike = qty > mean
        z_score = abs(qty - mean) / (std if std > 0 else 1.0)

        anomalies.append({
            "date": str(row["date"]),
            "product_id": int(row["product_id"]),
            "product_name": str(row["product_name"]),
            "quantity_sold": qty,
            "expected_range": f"{max(1, int(mean - std))} - {int(mean + std)} units",
            "deviation_score": round(z_score, 2),
            "anomaly_type": "Unusual Spike" if is_spike else "Unusual Drop",
            "alert_level": "High" if z_score > 2.5 else "Medium"
        })

    return anomalies
