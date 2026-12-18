from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/inventory", tags=["Inventory & Stock Operations"])

@router.get("/movements", response_model=List[schemas.StockMovementResponse])
def get_stock_movements(
    product_id: Optional[int] = Query(None),
    movement_type: Optional[str] = Query(None),
    limit: int = Query(100),
    db: Session = Depends(get_db)
):
    query = db.query(models.StockMovement).order_by(models.StockMovement.created_at.desc())
    if product_id:
        query = query.filter(models.StockMovement.product_id == product_id)
    if movement_type:
        query = query.filter(models.StockMovement.movement_type == movement_type)

    movements = query.limit(limit).all()
    results = []
    for m in movements:
        results.append({
            "id": m.id,
            "product_id": m.product_id,
            "product_name": m.product.product_name if m.product else "Deleted Product",
            "movement_type": m.movement_type,
            "quantity": m.quantity,
            "previous_quantity": m.previous_quantity,
            "new_quantity": m.new_quantity,
            "reason": m.reason,
            "reference_id": m.reference_id,
            "created_at": m.created_at
        })
    return results

@router.post("/adjust")
def adjust_stock(
    adj: schemas.StockAdjustmentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    product = db.query(models.Product).filter(models.Product.id == adj.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    qty = adj.quantity
    prev_qty = product.available_quantity

    if adj.movement_type in ["STOCK_IN"]:
        new_qty = prev_qty + abs(qty)
    elif adj.movement_type in ["STOCK_OUT", "DAMAGE"]:
        if prev_qty < abs(qty):
            raise HTTPException(status_code=400, detail="Cannot deduct more than available quantity")
        new_qty = prev_qty - abs(qty)
    elif adj.movement_type in ["ADJUSTMENT"]:
        new_qty = abs(qty)  # set directly
    else:
        raise HTTPException(status_code=400, detail="Invalid movement type")

    product.available_quantity = new_qty

    movement = models.StockMovement(
        product_id=product.id,
        movement_type=adj.movement_type,
        quantity=new_qty - prev_qty,
        previous_quantity=prev_qty,
        new_quantity=new_qty,
        reason=adj.reason,
        reference_id=f"ADJ-{current_user.username.upper()}"
    )
    db.add(movement)

    # Trigger notification if low or zero
    if new_qty == 0:
        notif = models.Notification(
            title="Product Out of Stock",
            message=f"{product.product_name} ({product.part_number}) is completely OUT OF STOCK.",
            type="OUT_OF_STOCK",
            severity="danger",
            reference_id=str(product.id)
        )
        db.add(notif)
    elif new_qty <= product.minimum_stock:
        notif = models.Notification(
            title="Low Stock Warning",
            message=f"{product.product_name} is running low ({new_qty} left, minimum {product.minimum_stock}).",
            type="LOW_STOCK",
            severity="warning",
            reference_id=str(product.id)
        )
        db.add(notif)

    db.commit()
    db.refresh(product)
    return {
        "message": "Stock adjusted successfully",
        "product_id": product.id,
        "product_name": product.product_name,
        "previous_quantity": prev_qty,
        "new_quantity": new_qty,
        "movement_type": adj.movement_type
    }

@router.put("/shelf-location/{product_id}")
def update_shelf_location(
    product_id: int,
    location: str = Query(..., description="e.g. A2-S3-B4"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    product.warehouse_location = location.strip().upper()
    db.commit()
    return {"message": "Warehouse location updated", "product_id": product_id, "warehouse_location": product.warehouse_location}
