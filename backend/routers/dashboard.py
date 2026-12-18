from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
import models
from ml_engine import train_and_forecast_demand

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard Analytics"])

@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    products = db.query(models.Product).all()
    total_products = len(products)
    total_qty = sum(p.available_quantity for p in products)
    total_val = sum(p.available_quantity * p.purchase_price for p in products)
    retail_val = sum(p.available_quantity * p.selling_price for p in products)

    low_stock_items = sum(1 for p in products if 0 < p.available_quantity <= p.minimum_stock)
    out_of_stock_items = sum(1 for p in products if p.available_quantity == 0)

    # Today's Sales
    today_str = datetime.utcnow().strftime("%Y-%m-%d")
    today_sales = (
        db.query(func.coalesce(func.sum(models.Sale.total_amount), 0.0))
        .filter(func.date(models.Sale.created_at) == today_str)
        .scalar()
    )

    # 30-Day Monthly Revenue & Gross Profit
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    month_sales = db.query(models.Sale).filter(models.Sale.created_at >= thirty_days_ago).all()
    monthly_revenue = sum(s.total_amount for s in month_sales)

    # Gross profit computation = Total Revenue - Total Cost of items sold
    gross_profit = 0.0
    for s in month_sales:
        cost = sum(item.cost_price * item.quantity for item in s.items)
        gross_profit += (s.total_amount - cost)

    # Category distribution for donut chart
    cat_distribution = (
        db.query(
            models.Category.name,
            func.count(models.Product.id).label("count"),
            func.coalesce(func.sum(models.Product.available_quantity), 0).label("total_stock")
        )
        .join(models.Product, models.Category.id == models.Product.category_id)
        .group_by(models.Category.id)
        .all()
    )
    categories_chart = [
        {"name": c[0], "value": c[1], "stock": c[2]}
        for c in cat_distribution
    ]

    # Top selling products for bar chart
    top_items = (
        db.query(
            models.Product.product_name,
            func.sum(models.SaleItem.quantity).label("units_sold"),
            func.sum(models.SaleItem.total_price).label("revenue")
        )
        .join(models.SaleItem, models.Product.id == models.SaleItem.product_id)
        .group_by(models.Product.id)
        .order_by(func.sum(models.SaleItem.quantity).desc())
        .limit(6)
        .all()
    )
    top_selling_chart = [
        {"name": item[0][:20], "sold": int(item[1]), "revenue": round(float(item[2]), 2)}
        for item in top_items
    ]

    # Monthly / Weekly Sales Trend (last 6 months or 30 days)
    # Group sales by month or week
    sales_all = db.query(models.Sale).order_by(models.Sale.created_at.asc()).all()
    monthly_sales_trend = {}
    for s in sales_all:
        month_label = s.created_at.strftime("%b %Y")
        monthly_sales_trend[month_label] = monthly_sales_trend.get(month_label, 0.0) + s.total_amount

    sales_trend_chart = [
        {"month": k, "revenue": round(v, 2)}
        for k, v in list(monthly_sales_trend.items())[-6:]
    ]
    if not sales_trend_chart:
        sales_trend_chart = [{"month": "Current", "revenue": round(monthly_revenue, 2)}]

    # Fast vs Slow moving breakdown
    forecasts = train_and_forecast_demand(db)
    velocity_counts = {"Fast Moving": 0, "Medium Moving": 0, "Slow Moving": 0}
    for f in forecasts:
        v = f.get("velocity_cluster", "Medium Moving")
        velocity_counts[v] = velocity_counts.get(v, 0) + 1

    velocity_chart = [
        {"name": k, "count": v}
        for k, v in velocity_counts.items()
    ]

    return {
        "kpis": {
            "total_products": total_products,
            "total_inventory_qty": total_qty,
            "total_inventory_value": round(total_val, 2),
            "retail_value": round(retail_val, 2),
            "today_sales": round(float(today_sales), 2),
            "monthly_revenue": round(monthly_revenue, 2),
            "gross_profit": round(gross_profit, 2),
            "profit_margin": round((gross_profit / monthly_revenue * 100) if monthly_revenue > 0 else 0, 1),
            "low_stock_count": low_stock_items,
            "out_of_stock_count": out_of_stock_items
        },
        "charts": {
            "sales_trend": sales_trend_chart,
            "categories": categories_chart,
            "top_selling": top_selling_chart,
            "velocity": velocity_chart
        }
    }
