from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/categories", tags=["Categories & Hierarchy"])

@router.get("", response_model=List[schemas.CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return db.query(models.Category).order_by(models.Category.level, models.Category.name).all()

@router.post("", response_model=schemas.CategoryResponse)
def create_category(cat: schemas.CategoryCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_manager_or_admin)):
    existing = db.query(models.Category).filter(models.Category.name == cat.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category already exists")
    new_cat = models.Category(
        name=cat.name,
        level=cat.level,
        description=cat.description
    )
    db.add(new_cat)
    db.commit()
    db.refresh(new_cat)
    return new_cat

@router.post("/subcategories", response_model=schemas.SubcategoryResponse)
def create_subcategory(sub: schemas.SubcategoryCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_manager_or_admin)):
    new_sub = models.Subcategory(
        category_id=sub.category_id,
        name=sub.name,
        description=sub.description
    )
    db.add(new_sub)
    db.commit()
    db.refresh(new_sub)
    return new_sub

@router.get("/brands", response_model=List[schemas.BrandResponse])
def get_brands(db: Session = Depends(get_db)):
    return db.query(models.Brand).order_by(models.Brand.name).all()

@router.post("/brands", response_model=schemas.BrandResponse)
def create_brand(b: schemas.BrandCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_manager_or_admin)):
    new_b = models.Brand(name=b.name, country=b.country, description=b.description)
    db.add(new_b)
    db.commit()
    db.refresh(new_b)
    return new_b
