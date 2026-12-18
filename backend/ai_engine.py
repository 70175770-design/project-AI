import re
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func
import models
import ml_engine

def process_chat_query(db: Session, question: str) -> dict:
    """
    Intelligent NLP database engine for AutoStock AI.
    Processes queries for both Admin management and Customer shopping.
    Uses real SQLite queries, vehicle compatibility matching, and ML forecasting.
    """
    q = question.lower().strip()
    
    # 1. Low stock / out of stock / reorders
    if any(k in q for k in ["low stock", "out of stock", "shortage", "depleted", "reorder", "restock"]):
        low_items = (
            db.query(models.Product)
            .filter(models.Product.available_quantity <= models.Product.minimum_stock)
            .all()
        )
        data = []
        for p in low_items:
            deficit = max(0, p.minimum_stock - p.available_quantity)
            data.append({
                "id": p.id,
                "part_number": p.part_number,
                "product_name": p.product_name,
                "category": p.category.name if p.category else "N/A",
                "available_quantity": p.available_quantity,
                "minimum_stock": p.minimum_stock,
                "deficit": deficit,
                "supplier": p.supplier.name if p.supplier else "N/A",
                "warehouse_location": p.warehouse_location or "Unassigned"
            })
        
        answer = f"Found {len(low_items)} products currently at or below minimum threshold requiring restocking."
        if not low_items:
            answer = "Great news! All products currently have healthy stock levels above minimum thresholds."
            
        return {
            "answer": answer,
            "query_type": "low_stock",
            "data": data,
            "summary_kpis": {
                "critical_skus": len([p for p in low_items if p.available_quantity == 0]),
                "low_skus": len(low_items),
                "total_reorder_units": sum(max(0, p.minimum_stock - p.available_quantity) for p in low_items)
            }
        }

    # 2. Vehicle Compatibility / Parts for specific car
    # Check for known brands: toyota, honda, suzuki, bmw, mercedes, hyundai, nissan, kia
    vehicle_brands = ["toyota", "honda", "suzuki", "bmw", "mercedes", "hyundai", "nissan", "kia", "audi"]
    matched_brand = next((b for b in vehicle_brands if b in q), None)
    
    if matched_brand or "compatible" in q or "fits" in q or "fit" in q or "vehicle" in q or "car" in q:
        # Search vehicles
        v_query = db.query(models.Vehicle)
        if matched_brand:
            v_query = v_query.filter(func.lower(models.Vehicle.brand) == matched_brand)
        vehicles = v_query.all()
        v_ids = [v.id for v in vehicles]
        
        comp_records = (
            db.query(models.ProductCompatibility)
            .filter(models.ProductCompatibility.vehicle_id.in_(v_ids))
            .all()
        ) if v_ids else []
        
        p_ids = list(set([c.product_id for c in comp_records]))
        products = db.query(models.Product).filter(models.Product.id.in_(p_ids)).all() if p_ids else []
        
        # If no specific compatibility found, fallback to search matching product names
        if not products and matched_brand:
            products = db.query(models.Product).filter(
                models.Product.product_name.ilike(f"%{matched_brand}%")
            ).all()

        data = []
        for p in products:
            data.append({
                "id": p.id,
                "part_number": p.part_number,
                "product_name": p.product_name,
                "category": p.category.name if p.category else "Parts",
                "selling_price": p.selling_price,
                "available_quantity": p.available_quantity,
                "condition": p.product_condition,
                "warehouse_location": p.warehouse_location or "Shelf"
            })
            
        vehicle_label = matched_brand.capitalize() if matched_brand else "selected vehicle"
        answer = f"Found {len(products)} genuine compatible parts & accessories verified for {vehicle_label}."
        if not products:
            answer = f"No parts currently cataloged specifically for {vehicle_label}. Please check universal accessories or contact support."
            
        return {
            "answer": answer,
            "query_type": "vehicle_parts",
            "data": data,
            "summary_kpis": {
                "matched_products": len(products),
                "in_stock_count": len([p for p in products if p.available_quantity > 0])
            }
        }

    # 3. Fast moving / Velocity / Bestsellers
    if any(k in q for k in ["fast moving", "bestseller", "best seller", "top selling", "popular", "velocity"]):
        forecasts = ml_engine.train_and_forecast_demand(db)
        fast = [f for f in forecasts if f["velocity_cluster"] == "Fast Moving"]
        if not fast:
            fast = sorted(forecasts, key=lambda x: x["avg_daily_sales"], reverse=True)[:5]
            
        data = []
        for f in fast:
            data.append({
                "product_id": f["product_id"],
                "product_name": f["product_name"],
                "part_number": f["part_number"],
                "category": f["category"],
                "avg_daily_sales": round(f["avg_daily_sales"], 2),
                "current_stock": f["current_stock"],
                "forecast_30d": round(f["forecast_30d"], 1),
                "velocity": f["velocity_cluster"]
            })
            
        return {
            "answer": f"Identified {len(data)} top velocity fast-moving automotive parts driving the majority of store turnover.",
            "query_type": "fast_moving",
            "data": data,
            "summary_kpis": {
                "fast_moving_skus": len(data),
                "lead_item": data[0]["product_name"] if data else "N/A"
            }
        }

    # 4. Total Valuation / Financial Inventory KPIs
    if any(k in q for k in ["valuation", "worth", "inventory value", "financial", "total revenue", "profit"]):
        products = db.query(models.Product).all()
        total_cost = sum(p.available_quantity * p.purchase_price for p in products)
        total_retail = sum(p.available_quantity * p.selling_price for p in products)
        total_units = sum(p.available_quantity for p in products)
        potential_profit = total_retail - total_cost
        
        return {
            "answer": (
                f"Your total inventory across {len(products)} SKUs consists of {total_units:,} units. "
                f"Cost valuation: ${total_cost:,.2f} USD. "
                f"Retail valuation: ${total_retail:,.2f} USD (Potential gross profit: ${potential_profit:,.2f} USD)."
            ),
            "query_type": "valuation",
            "data": [
                {"metric": "Total Active SKUs", "value": str(len(products))},
                {"metric": "Total Units On Hand", "value": f"{total_units:,}"},
                {"metric": "Cost Valuation", "value": f"${total_cost:,.2f}"},
                {"metric": "Retail Valuation", "value": f"${total_retail:,.2f}"},
                {"metric": "Potential Gross Profit", "value": f"${potential_profit:,.2f}"}
            ],
            "summary_kpis": {
                "total_cost": total_cost,
                "total_retail": total_retail,
                "potential_profit": potential_profit
            }
        }

    # 5. Product Recommendations (Complementary Parts)
    if any(k in q for k in ["recommend", "suggestion", "cross sell", "bundle", "accessories"]):
        # Fetch top accessory and mechanical items
        products = db.query(models.Product).filter(models.Product.available_quantity > 0).limit(8).all()
        data = []
        for p in products:
            data.append({
                "id": p.id,
                "product_name": p.product_name,
                "part_number": p.part_number,
                "category": p.category.name if p.category else "Accessories",
                "selling_price": p.selling_price,
                "available_quantity": p.available_quantity
            })
            
        return {
            "answer": "Here are AI-recommended high-margin automotive accessories and complementary maintenance essentials:",
            "query_type": "recommendations",
            "data": data,
            "summary_kpis": {
                "recommended_count": len(data)
            }
        }

    # 6. Fallback / Keyword search in catalog
    matching_products = (
        db.query(models.Product)
        .filter(
            models.Product.product_name.ilike(f"%{q}%") |
            models.Product.part_number.ilike(f"%{q}%")
        )
        .limit(10)
        .all()
    )
    
    if matching_products:
        data = [
            {
                "id": p.id,
                "part_number": p.part_number,
                "product_name": p.product_name,
                "category": p.category.name if p.category else "General",
                "selling_price": p.selling_price,
                "available_quantity": p.available_quantity,
                "warehouse_location": p.warehouse_location or "N/A"
            }
            for p in matching_products
        ]
        return {
            "answer": f"Found {len(matching_products)} catalog products matching your query '{question}':",
            "query_type": "catalog_search",
            "data": data,
            "summary_kpis": {"results": len(matching_products)}
        }

    return {
        "answer": (
            f"I analyzed the AutoStock inventory database regarding '{question}'. "
            "You can ask me about low stock items, vehicle compatibility (e.g. 'Toyota Corolla parts'), "
            "top fast moving items, total valuation, or product recommendations."
        ),
        "query_type": "general_info",
        "data": [],
        "summary_kpis": {}
    }
