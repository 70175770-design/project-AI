from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/products", tags=["Product Management"])

def format_product_response(p: models.Product) -> dict:
    return {
        "id": p.id,
        "product_name": p.product_name,
        "category_id": p.category_id,
        "subcategory_id": p.subcategory_id,
        "brand_id": p.brand_id,
        "part_number": p.part_number,
        "oem_number": p.oem_number,
        "purchase_price": p.purchase_price,
        "selling_price": p.selling_price,
        "available_quantity": p.available_quantity,
        "minimum_stock": p.minimum_stock,
        "maximum_stock": p.maximum_stock,
        "supplier_id": p.supplier_id,
        "warehouse_location": p.warehouse_location,
        "warranty": p.warranty,
        "product_condition": p.product_condition,
        "expiry_date": p.expiry_date,
        "barcode": p.barcode,
        "product_image": p.product_image,
        "description": p.description,
        "date_added": p.date_added,
        "category_name": p.category.name if p.category else None,
        "subcategory_name": p.subcategory.name if p.subcategory else None,
        "brand_name": p.brand.name if p.brand else None,
        "supplier_name": p.supplier.company if p.supplier else None,
        "compatibilities": [
            {
                "id": c.id,
                "notes": c.notes,
                "vehicle": {
                    "id": c.vehicle.id,
                    "brand": c.vehicle.brand,
                    "model": c.vehicle.model,
                    "manufacturing_year": c.vehicle.manufacturing_year,
                    "engine_capacity": c.vehicle.engine_capacity,
                    "engine_type": c.vehicle.engine_type,
                    "transmission": c.vehicle.transmission,
                }
            }
            for c in p.compatibilities if c.vehicle
        ]
    }

@router.get("")
def list_products(
    search: Optional[str] = Query(None),
    category_id: Optional[int] = Query(None),
    brand_id: Optional[int] = Query(None),
    stock_status: Optional[str] = Query(None),  # all, low, out, in_stock
    sort_by: Optional[str] = Query("id"),  # price_asc, price_desc, stock_asc, stock_desc, name, id
    db: Session = Depends(get_db)
):
    query = db.query(models.Product)

    if search:
        search_fmt = f"%{search.strip()}%"
        query = query.filter(
            (models.Product.product_name.ilike(search_fmt)) |
            (models.Product.part_number.ilike(search_fmt)) |
            (models.Product.oem_number.ilike(search_fmt)) |
            (models.Product.barcode.ilike(search_fmt))
        )

    if category_id:
        query = query.filter(models.Product.category_id == category_id)

    if brand_id:
        query = query.filter(models.Product.brand_id == brand_id)

    if stock_status == "low":
        query = query.filter(models.Product.available_quantity <= models.Product.minimum_stock, models.Product.available_quantity > 0)
    elif stock_status == "out":
        query = query.filter(models.Product.available_quantity == 0)
    elif stock_status == "in_stock":
        query = query.filter(models.Product.available_quantity > models.Product.minimum_stock)

    if sort_by == "price_asc":
        query = query.order_by(models.Product.selling_price.asc())
    elif sort_by == "price_desc":
        query = query.order_by(models.Product.selling_price.desc())
    elif sort_by == "stock_asc":
        query = query.order_by(models.Product.available_quantity.asc())
    elif sort_by == "stock_desc":
        query = query.order_by(models.Product.available_quantity.desc())
    elif sort_by == "name":
        query = query.order_by(models.Product.product_name.asc())
    else:
        query = query.order_by(models.Product.id.asc())

    products = query.all()
    return [format_product_response(p) for p in products]

@router.get("/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return format_product_response(p)

@router.post("")
def create_product(
    prod: schemas.ProductCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    # Auto-generate barcode if not provided
    barcode = prod.barcode or f"AUTO-{prod.part_number.upper().replace(' ', '')}"
    
    new_product = models.Product(
        product_name=prod.product_name,
        category_id=prod.category_id,
        subcategory_id=prod.subcategory_id,
        brand_id=prod.brand_id,
        part_number=prod.part_number,
        oem_number=prod.oem_number,
        purchase_price=prod.purchase_price,
        selling_price=prod.selling_price,
        available_quantity=prod.available_quantity,
        minimum_stock=prod.minimum_stock,
        maximum_stock=prod.maximum_stock,
        supplier_id=prod.supplier_id,
        warehouse_location=prod.warehouse_location or "A1-S1-B1",
        warranty=prod.warranty or "12 Months",
        product_condition=prod.product_condition or "New",
        expiry_date=prod.expiry_date,
        barcode=barcode,
        product_image=prod.product_image or "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=400&q=80",
        description=prod.description
    )
    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    # Initial stock movement
    if prod.available_quantity > 0:
        mov = models.StockMovement(
            product_id=new_product.id,
            movement_type="STOCK_IN",
            quantity=prod.available_quantity,
            previous_quantity=0,
            new_quantity=prod.available_quantity,
            reason="Initial inventory entry on product creation",
            reference_id=f"INIT-{new_product.id}"
        )
        db.add(mov)

    # Add compatible vehicles
    if prod.compatible_vehicle_ids:
        for vid in prod.compatible_vehicle_ids:
            compat = models.ProductCompatibility(
                product_id=new_product.id,
                vehicle_id=vid
            )
            db.add(compat)

    db.commit()
    db.refresh(new_product)
    return format_product_response(new_product)

@router.put("/{product_id}")
def update_product(
    product_id: int,
    prod_update: schemas.ProductUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    p = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")

    update_dict = prod_update.model_dump(exclude_unset=True)
    compat_ids = update_dict.pop("compatible_vehicle_ids", None)

    # If quantity changed directly in edit, record movement
    if "available_quantity" in update_dict and update_dict["available_quantity"] != p.available_quantity:
        new_q = update_dict["available_quantity"]
        diff = new_q - p.available_quantity
        mov = models.StockMovement(
            product_id=p.id,
            movement_type="ADJUSTMENT",
            quantity=diff,
            previous_quantity=p.available_quantity,
            new_quantity=new_q,
            reason="Product catalog manual quantity edit",
            reference_id=f"EDIT-{p.id}"
        )
        db.add(mov)

    for key, val in update_dict.items():
        setattr(p, key, val)

    if compat_ids is not None:
        db.query(models.ProductCompatibility).filter(models.ProductCompatibility.product_id == p.id).delete()
        for vid in compat_ids:
            compat = models.ProductCompatibility(product_id=p.id, vehicle_id=vid)
            db.add(compat)

    db.commit()
    db.refresh(p)
    return format_product_response(p)

@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin)
):
    p = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")

    db.delete(p)
    db.commit()
    return {"message": "Product successfully deleted", "id": product_id}
