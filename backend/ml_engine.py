import math
from datetime import datetime, timedelta
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.cluster import KMeans
from sklearn.ensemble import IsolationForest
from sqlalchemy.orm import Session
import models

def train_and_forecast_demand(db: Session):
    """
    Train Linear Regression models on historical sales data to forecast 7, 15, and 30 day demand.
    Also computes velocity clustering (K-Means), stock depletion days, and smart restocking advice.
    """
    products = db.query(models.Product).all()
    if not products:
        return []

    # Fetch all sales items with sale dates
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

    # Convert to pandas DataFrame
    if not sale_items:
        # Fallback if no sales data exists
        results = []
        for p in products:
            results.append({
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
                "confidence_score": 0.70
            })
        return results

    df_sales = pd.DataFrame([
        {
            "product_id": s[0],
            "quantity": s[1],
            "total_price": s[2],
            "date": s[3].date() if isinstance(s[3], datetime) else datetime.strptime(str(s[3])[:10], "%Y-%m-%d").date()
        }
        for s in sale_items
    ])

    # Date range analysis
    min_date = df_sales["date"].min()
    max_date = df_sales["date"].max()
    total_days = max(1, (max_date - min_date).days + 1)

    # Calculate product level stats for K-Means Clustering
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

    # Perform K-Means Clustering for Fast / Medium / Slow Moving
    if len(df_stats) >= 3 and df_stats["total_qty"].sum() > 0:
        features = df_stats[["total_qty", "total_rev", "avg_daily"]].values
        # Normalize features
        norm_features = (features - features.min(axis=0)) / (features.max(axis=0) - features.min(axis=0) + 1e-6)
        kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
        clusters = kmeans.fit_predict(norm_features)
        
        # Determine ranking of cluster centers by total_qty to label Fast, Medium, Slow correctly
        cluster_means = [df_stats.iloc[clusters == i]["total_qty"].mean() for i in range(3)]
        ranked_clusters = np.argsort(cluster_means)  # 0: slowest, 1: mid, 2: fastest
        
        label_map = {
            ranked_clusters[0]: "Slow Moving",
            ranked_clusters[1]: "Medium Moving",
            ranked_clusters[2]: "Fast Moving"
        }
        df_stats["cluster_label"] = [label_map[c] for c in clusters]
    else:
        # Heuristic fallback if very few items
        def assign_cluster(qty):
            if qty > 50:
                return "Fast Moving"
            elif qty > 15:
                return "Medium Moving"
            return "Slow Moving"
        df_stats["cluster_label"] = df_stats["total_qty"].apply(assign_cluster)

    cluster_dict = dict(zip(df_stats["product_id"], df_stats["cluster_label"]))

    # Pending purchase quantities by product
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
            # Group daily sales
            daily_series = p_sales.groupby("date")["quantity"].sum().reset_index()
            daily_series["day_num"] = (daily_series["date"] - min_date).apply(lambda d: d.days)
            
            X = daily_series[["day_num"]].values
            y = daily_series["quantity"].values
            
            reg = LinearRegression()
            reg.fit(X, y)
            
            # Predict future intervals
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
            # Baseline estimation from whatever sales exist
            total_sold = float(p_sales["quantity"].sum()) if not p_sales.empty else 0.0
            avg_daily = total_sold / total_days if total_days > 0 else 0.1
            pred_7 = round(avg_daily * 7, 1)
            pred_15 = round(avg_daily * 15, 1)
            pred_30 = round(avg_daily * 30, 1)
            confidence = 0.70

        # Stock depletion estimation
        effective_daily = max(avg_daily, 0.05)
        days_remaining = round(p.available_quantity / effective_daily, 1)
        if days_remaining > 365:
            days_remaining = 365.0

        # Smart Restocking Reorder calculation
        # Lead time = 7 days, Safety stock = 1.5 * weekly demand or min_stock
        lead_time_days = 7
        safety_stock = max(p.minimum_stock, int(avg_daily * 7 * 1.5))
        pending_qty = pending_dict.get(p.id, 0)
        
        # Formula: Reorder = (Avg Daily * Lead Time) + Safety Stock - Current Stock - Pending PO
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

    df = pd.DataFrame([
        {
            "product_id": s[0],
            "product_name": s[1],
            "quantity": s[2],
            "date": str(s[3])[:10] if s[3] else str(datetime.utcnow().date())
        }
        for s in sale_items
    ])

    # Aggregate by date and product
    agg = df.groupby(["date", "product_id", "product_name"])["quantity"].sum().reset_index()

    if len(agg) < 5:
        return []

    # Fit Isolation Forest
    iso = IsolationForest(contamination=0.08, random_state=42)
    agg["anomaly_score"] = iso.fit_predict(agg[["quantity"]])
    
    # Calculate product mean & std for readable context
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
