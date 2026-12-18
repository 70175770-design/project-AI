from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/suppliers", tags=["Supplier Management"])

@router.get("", response_model=List[schemas.SupplierResponse])
def get_suppliers(db: Session = Depends(get_db)):
    return db.query(models.Supplier).order_by(models.Supplier.name).all()

@router.get("/{supplier_id}")
def get_supplier_details(supplier_id: int, db: Session = Depends(get_db)):
    sup = db.query(models.Supplier).filter(models.Supplier.id == supplier_id).first()
    if not sup:
        raise HTTPException(status_code=404, detail="Supplier not found")

    products = db.query(models.Product).filter(models.Product.supplier_id == sup.id).all()
    purchases = db.query(models.PurchaseOrder).filter(models.PurchaseOrder.supplier_id == sup.id).order_by(models.PurchaseOrder.created_at.desc()).all()

    return {
        "id": sup.id,
        "name": sup.name,
        "company": sup.company,
        "phone": sup.phone,
        "email": sup.email,
        "address": sup.address,
        "supplied_categories": sup.supplied_categories,
        "payment_terms": sup.payment_terms,
        "rating": sup.rating,
        "created_at": sup.created_at,
        "products_count": len(products),
        "total_po_count": len(purchases),
        "total_spend": sum(po.total_amount for po in purchases),
        "products": [{"id": p.id, "product_name": p.product_name, "part_number": p.part_number, "stock": p.available_quantity} for p in products]
    }

@router.post("", response_model=schemas.SupplierResponse)
def create_supplier(
    sup: schemas.SupplierCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    new_sup = models.Supplier(
        name=sup.name,
        company=sup.company,
        phone=sup.phone,
        email=sup.email,
        address=sup.address,
        supplied_categories=sup.supplied_categories,
        payment_terms=sup.payment_terms or "Net 30",
        rating=sup.rating or 4.8
    )
    db.add(new_sup)
    db.commit()
    db.refresh(new_sup)
    return new_sup

@router.put("/{supplier_id}", response_model=schemas.SupplierResponse)
def update_supplier(
    supplier_id: int,
    sup_update: schemas.SupplierCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    sup = db.query(models.Supplier).filter(models.Supplier.id == supplier_id).first()
    if not sup:
        raise HTTPException(status_code=404, detail="Supplier not found")

    for field, val in sup_update.model_dump().items():
        setattr(sup, field, val)

    db.commit()
    db.refresh(sup)
    return sup

@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    sup = db.query(models.Supplier).filter(models.Supplier.id == supplier_id).first()
    if not sup:
        raise HTTPException(status_code=404, detail="Supplier not found")
    db.delete(sup)
    db.commit()
    return {"message": "Supplier deleted successfully", "id": supplier_id}
