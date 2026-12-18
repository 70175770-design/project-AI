import uuid
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/sales", tags=["Sales & POS"])

@router.get("")
def list_sales(
    limit: int = Query(50),
    customer_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(models.Sale).order_by(models.Sale.created_at.desc())
    if customer_id:
        query = query.filter(models.Sale.customer_id == customer_id)

    sales = query.limit(limit).all()
    results = []
    for s in sales:
        results.append({
            "id": s.id,
            "invoice_number": s.invoice_number,
            "customer_id": s.customer_id,
            "customer_name": s.customer.name if s.customer else "Walk-in Customer",
            "customer_phone": s.customer.phone if s.customer else "N/A",
            "subtotal": s.subtotal,
            "discount_amount": s.discount_amount,
            "tax_amount": s.tax_amount,
            "total_amount": s.total_amount,
            "payment_method": s.payment_method,
            "notes": s.notes,
            "created_at": s.created_at,
            "items_count": sum(i.quantity for i in s.items),
            "items": [
                {
                    "id": item.id,
                    "product_id": item.product_id,
                    "product_name": item.product.product_name if item.product else "Unknown Part",
                    "part_number": item.product.part_number if item.product else "",
                    "quantity": item.quantity,
                    "unit_price": item.unit_price,
                    "cost_price": item.cost_price,
                    "total_price": item.total_price
                }
                for item in s.items
            ]
        })
    return results

@router.get("/{sale_id}")
def get_sale(sale_id: int, db: Session = Depends(get_db)):
    s = db.query(models.Sale).filter(models.Sale.id == sale_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Sale transaction not found")
    return {
        "id": s.id,
        "invoice_number": s.invoice_number,
        "customer_id": s.customer_id,
        "customer_name": s.customer.name if s.customer else "Walk-in Customer",
        "customer_phone": s.customer.phone if s.customer else "",
        "customer_email": s.customer.email if s.customer else "",
        "subtotal": s.subtotal,
        "discount_amount": s.discount_amount,
        "tax_amount": s.tax_amount,
        "total_amount": s.total_amount,
        "payment_method": s.payment_method,
        "notes": s.notes,
        "created_at": s.created_at,
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product.product_name if item.product else "Unknown Part",
                "part_number": item.product.part_number if item.product else "",
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "cost_price": item.cost_price,
                "total_price": item.total_price
            }
            for item in s.items
        ]
    }

@router.post("", response_model=schemas.SaleResponse)
def create_sale(
    sale_in: schemas.SaleCreate,
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth.get_optional_current_user)
):
    if not sale_in.items:
        raise HTTPException(status_code=400, detail="Sale must contain at least one item")

    # Generate unique invoice number: INV-YYYYMMDD-XXXX
    date_str = datetime.utcnow().strftime("%Y%m%d")
    short_uuid = uuid.uuid4().hex[:6].upper()
    invoice_number = f"INV-{date_str}-{short_uuid}"

    subtotal = 0.0
    sale_items = []

    # Validate stock and calculate subtotal
    for item in sale_in.items:
        prod = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if not prod:
            raise HTTPException(status_code=404, detail=f"Product ID {item.product_id} not found")
        if prod.available_quantity < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for '{prod.product_name}'. Requested {item.quantity}, available {prod.available_quantity}."
            )

        line_total = item.quantity * item.unit_price
        subtotal += line_total

        sale_item = models.SaleItem(
            product_id=prod.id,
            quantity=item.quantity,
            unit_price=item.unit_price,
            cost_price=prod.purchase_price,  # record exact cost at time of sale
            total_price=line_total
        )
        sale_items.append((prod, sale_item))

    # Calculate final total
    total_amount = max(0.0, subtotal - sale_in.discount_amount + sale_in.tax_amount)

    new_sale = models.Sale(
        invoice_number=invoice_number,
        customer_id=sale_in.customer_id,
        user_id=current_user.id if current_user else None,
        subtotal=subtotal,
        discount_amount=sale_in.discount_amount,
        tax_amount=sale_in.tax_amount,
        total_amount=total_amount,
        payment_method=sale_in.payment_method,
        notes=sale_in.notes or "ORDER_CONFIRMED"
    )
    db.add(new_sale)
    db.flush()  # to get new_sale.id

    # Deduct stock and record stock movements
    for prod, item_record in sale_items:
        item_record.sale_id = new_sale.id
        db.add(item_record)

        prev_qty = prod.available_quantity
        new_qty = prev_qty - item_record.quantity
        prod.available_quantity = new_qty

        # Record movement
        mov = models.StockMovement(
            product_id=prod.id,
            movement_type="SALE",
            quantity=-item_record.quantity,
            previous_quantity=prev_qty,
            new_quantity=new_qty,
            reason=f"POS Sale - {invoice_number}",
            reference_id=invoice_number
        )
        db.add(mov)

        # Check stock alerts
        if new_qty == 0:
            notif = models.Notification(
                title="Stock Depleted",
                message=f"Product {prod.product_name} is now OUT OF STOCK following sale {invoice_number}.",
                type="OUT_OF_STOCK",
                severity="danger",
                reference_id=str(prod.id)
            )
            db.add(notif)
        elif new_qty <= prod.minimum_stock:
            notif = models.Notification(
                title="Low Stock Alert",
                message=f"{prod.product_name} has dropped to {new_qty} units (min threshold {prod.minimum_stock}).",
                type="LOW_STOCK",
                severity="warning",
                reference_id=str(prod.id)
            )
            db.add(notif)

    db.commit()
    db.refresh(new_sale)

    return {
        "id": new_sale.id,
        "invoice_number": new_sale.invoice_number,
        "customer_id": new_sale.customer_id,
        "customer_name": new_sale.customer.name if new_sale.customer else "Walk-in Customer",
        "subtotal": new_sale.subtotal,
        "discount_amount": new_sale.discount_amount,
        "tax_amount": new_sale.tax_amount,
        "total_amount": new_sale.total_amount,
        "payment_method": new_sale.payment_method,
        "notes": new_sale.notes,
        "created_at": new_sale.created_at,
        "items": [
            {
                "id": it.id,
                "product_id": it.product_id,
                "product_name": it.product.product_name if it.product else "",
                "part_number": it.product.part_number if it.product else "",
                "quantity": it.quantity,
                "unit_price": it.unit_price,
                "cost_price": it.cost_price,
                "total_price": it.total_price
            }
            for it in new_sale.items
        ]
    }

@router.put("/{sale_id}/status")
def update_order_status(sale_id: int, status: str = Query(...), db: Session = Depends(get_db)):
    sale = db.query(models.Sale).filter(models.Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Order not found")
    sale.notes = status
    db.commit()
    return {"message": "Status updated successfully", "status": status}

@router.get("/track/{invoice_number}")
def track_order_by_invoice(invoice_number: str, db: Session = Depends(get_db)):
    s = db.query(models.Sale).filter(models.Sale.invoice_number == invoice_number).first()
    if not s:
        raise HTTPException(status_code=404, detail=f"Order {invoice_number} not found. Please verify your invoice number.")
    
    return {
        "invoice_number": s.invoice_number,
        "created_at": s.created_at,
        "status": s.notes or "ORDER_CONFIRMED",
        "customer_name": s.customer.name if s.customer else "Valued Customer",
        "customer_phone": s.customer.phone if s.customer else "N/A",
        "payment_method": s.payment_method,
        "total_amount": s.total_amount,
        "items": [
            {
                "product_name": item.product.product_name if item.product else "Automotive Part",
                "part_number": item.product.part_number if item.product else "",
                "quantity": item.quantity,
                "unit_price": item.unit_price,
                "total_price": item.total_price
            }
            for item in s.items
        ]
    }
