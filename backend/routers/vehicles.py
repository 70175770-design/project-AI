from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/vehicles", tags=["Vehicle Compatibility"])

@router.get("", response_model=List[schemas.VehicleResponse])
def get_all_vehicles(db: Session = Depends(get_db)):
    return db.query(models.Vehicle).order_by(models.Vehicle.brand, models.Vehicle.model, models.Vehicle.manufacturing_year.desc()).all()

@router.get("/brands")
def get_distinct_brands(db: Session = Depends(get_db)):
    brands = db.query(models.Vehicle.brand).distinct().order_by(models.Vehicle.brand).all()
    return [b[0] for b in brands]

@router.get("/models")
def get_models_by_brand(brand: str = Query(...), db: Session = Depends(get_db)):
    vehicle_models = db.query(models.Vehicle.model).filter(models.Vehicle.brand.ilike(brand)).distinct().order_by(models.Vehicle.model).all()
    return [m[0] for m in vehicle_models]

@router.get("/years")
def get_years_by_brand_and_model(brand: str = Query(...), model: str = Query(...), db: Session = Depends(get_db)):
    years = db.query(models.Vehicle.manufacturing_year).filter(
        models.Vehicle.brand.ilike(brand),
        models.Vehicle.model.ilike(model)
    ).distinct().order_by(models.Vehicle.manufacturing_year.desc()).all()
    return [y[0] for y in years]

@router.get("/engines")
def get_engines(brand: str = Query(...), model: str = Query(...), year: int = Query(...), db: Session = Depends(get_db)):
    engines = db.query(models.Vehicle).filter(
        models.Vehicle.brand.ilike(brand),
        models.Vehicle.model.ilike(model),
        models.Vehicle.manufacturing_year == year
    ).all()
    return [
        {
            "id": v.id,
            "engine_capacity": v.engine_capacity,
            "engine_type": v.engine_type,
            "transmission": v.transmission,
            "display_name": f"{v.engine_capacity or ''} {v.engine_type or ''} ({v.transmission or ''})".strip()
        }
        for v in engines
    ]

@router.get("/compatible-products")
def find_compatible_products(
    brand: str = Query(...),
    model: str = Query(...),
    year: Optional[int] = Query(None),
    vehicle_id: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    query = (
        db.query(models.Product)
        .join(models.ProductCompatibility, models.Product.id == models.ProductCompatibility.product_id)
        .join(models.Vehicle, models.ProductCompatibility.vehicle_id == models.Vehicle.id)
    )

    if vehicle_id:
        query = query.filter(models.Vehicle.id == vehicle_id)
    else:
        query = query.filter(models.Vehicle.brand.ilike(brand), models.Vehicle.model.ilike(model))
        if year:
            query = query.filter(models.Vehicle.manufacturing_year == year)

    products = query.distinct().all()
    return [
        {
            "id": p.id,
            "product_name": p.product_name,
            "part_number": p.part_number,
            "oem_number": p.oem_number,
            "category_name": p.category.name if p.category else "Uncategorized",
            "brand_name": p.brand.name if p.brand else "Unknown",
            "selling_price": p.selling_price,
            "available_quantity": p.available_quantity,
            "warehouse_location": p.warehouse_location,
            "warranty": p.warranty,
            "product_condition": p.product_condition,
            "product_image": p.product_image,
            "in_stock": p.available_quantity > 0
        }
        for p in products
    ]

@router.post("", response_model=schemas.VehicleResponse)
def create_vehicle(
    veh: schemas.VehicleCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_manager_or_admin)
):
    new_v = models.Vehicle(
        brand=veh.brand.strip(),
        model=veh.model.strip(),
        manufacturing_year=veh.manufacturing_year,
        engine_capacity=veh.engine_capacity,
        engine_type=veh.engine_type,
        transmission=veh.transmission
    )
    db.add(new_v)
    db.commit()
    db.refresh(new_v)
    return new_v
