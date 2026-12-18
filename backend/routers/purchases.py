import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/purchases", tags=["Purchase Orders & Procurement"])

@router.get("", response_model=List[schemas.PurchaseOrderResponse])
def list_purchase_orders(
    status: Optional[str] = Query(None),
    supplier_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(models.PurchaseOrder).order_by(models.PurchaseOrder.created_at.desc())
    if status:
        query = query.filter(models.PurchaseOrder.status == status.upper())
    if supplier_id:
        query = query.filter(models.PurchaseOrder.supplier_id == supplier_id)

    pos = query.all()
    results = []
    for po in pos:
        results.append({
            "id": po.id,
            "po_number": po.po_number,
            "supplier_id": po.supplier_id,
            "supplier_name": po.supplier.company if po.supplier else "N/A",
            "status": po.status,
            "total_amount": po.total_amount,
            "notes": po.notes,
            "created_at": po.created_at,
            "received_at": po.received_at,
            "items": [
                {
                    "id": it.id,
                    "product_id": it.product_id,
                    "product_name": it.product.product_name if it.product else "Unknown",
                    "part_number": it.product.part_number if it.product else "",
                    "quantity_ordered": it.quantity_ordered,
                    "quantity_received": it.quantity_received,
                    "unit_cost": it.unit_cost,
                    "total_cost": it.total_cost
                }
                for it in po.items
            ]
        })
    return results

@router.post("", response_model=schemas.PurchaseOrderResponse)
def create_purchase_order(
    po_in: schemas.PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    supplier = db.query(models.Supplier).filter(models.Supplier.id == po_in.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    date_str = datetime.utcnow().strftime("%Y%m%d")
    short_uuid = uuid.uuid4().hex[:5].upper()
    po_number = f"PO-{date_str}-{short_uuid}"

    total_amount = sum(item.quantity_ordered * item.unit_cost for item in po_in.items)

    new_po = models.PurchaseOrder(
        po_number=po_number,
        supplier_id=supplier.id,
        user_id=current_user.id,
        status="ORDERED",
        total_amount=total_amount,
        notes=po_in.notes
    )
    db.add(new_po)
    db.flush()

    for item in po_in.items:
        po_item = models.PurchaseOrderItem(
            po_id=new_po.id,
            product_id=item.product_id,
            quantity_ordered=item.quantity_ordered,
            quantity_received=0,
            unit_cost=item.unit_cost,
            total_cost=item.quantity_ordered * item.unit_cost
        )
        db.add(po_item)

    db.commit()
    db.refresh(new_po)
    return {
        "id": new_po.id,
        "po_number": new_po.po_number,
        "supplier_id": new_po.supplier_id,
        "supplier_name": supplier.company,
        "status": new_po.status,
        "total_amount": new_po.total_amount,
        "notes": new_po.notes,
        "created_at": new_po.created_at,
        "received_at": new_po.received_at,
        "items": [
            {
                "id": it.id,
                "product_id": it.product_id,
                "product_name": it.product.product_name if it.product else "",
                "part_number": it.product.part_number if it.product else "",
                "quantity_ordered": it.quantity_ordered,
                "quantity_received": it.quantity_received,
                "unit_cost": it.unit_cost,
                "total_cost": it.total_cost
            }
            for it in new_po.items
        ]
    }

@router.put("/{po_id}/receive")
def receive_purchase_order(
    po_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    po = db.query(models.PurchaseOrder).filter(models.PurchaseOrder.id == po_id).first()
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if po.status == "RECEIVED":
        raise HTTPException(status_code=400, detail="Purchase order has already been received")

    # Update stock for each item in the purchase order
    for item in po.items:
        prod = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if prod:
            item.quantity_received = item.quantity_ordered
            prev_qty = prod.available_quantity
            new_qty = prev_qty + item.quantity_ordered
            prod.available_quantity = new_qty
            # Update purchase cost if newer
            prod.purchase_price = item.unit_cost

            # Record stock movement
            mov = models.StockMovement(
                product_id=prod.id,
                movement_type="PURCHASE_RECEIPT",
                quantity=item.quantity_ordered,
                previous_quantity=prev_qty,
                new_quantity=new_qty,
                reason=f"Received PO {po.po_number}",
                reference_id=po.po_number
            )
            db.add(mov)

    po.status = "RECEIVED"
    po.received_at = datetime.utcnow()

    notif = models.Notification(
        title="Purchase Order Received",
        message=f"Purchase order {po.po_number} from {po.supplier.company if po.supplier else 'supplier'} received. Inventory restocked.",
        type="PURCHASE_STATUS",
        severity="success",
        reference_id=po.po_number
    )
    db.add(notif)

    db.commit()
    return {"message": "Purchase order marked as received and inventory updated", "po_id": po_id, "status": "RECEIVED"}
