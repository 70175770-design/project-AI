from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
import auth

router = APIRouter(prefix="/api/customers", tags=["Customer Management"])

@router.get("", response_model=List[schemas.CustomerResponse])
def get_customers(db: Session = Depends(get_db)):
    customers = db.query(models.Customer).all()
    results = []
    for c in customers:
        total_spent = sum(s.total_amount for s in c.sales)
        results.append({
            "id": c.id,
            "name": c.name,
            "phone": c.phone,
            "email": c.email,
            "address": c.address,
            "outstanding_balance": c.outstanding_balance,
            "created_at": c.created_at,
            "total_spent": round(total_spent, 2),
            "total_orders": len(c.sales)
        })
    return results

@router.get("/{customer_id}")
def get_customer_details(customer_id: int, db: Session = Depends(get_db)):
    c = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")

    sales = db.query(models.Sale).filter(models.Sale.customer_id == c.id).order_by(models.Sale.created_at.desc()).all()
    total_spent = sum(s.total_amount for s in sales)

    return {
        "id": c.id,
        "name": c.name,
        "phone": c.phone,
        "email": c.email,
        "address": c.address,
        "outstanding_balance": c.outstanding_balance,
        "created_at": c.created_at,
        "total_spent": round(total_spent, 2),
        "total_orders": len(sales),
        "sales": [
            {
                "id": s.id,
                "invoice_number": s.invoice_number,
                "total_amount": s.total_amount,
                "payment_method": s.payment_method,
                "created_at": s.created_at
            }
            for s in sales
        ]
    }

@router.post("", response_model=schemas.CustomerResponse)
def create_customer(
    cust: schemas.CustomerCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    new_c = models.Customer(
        name=cust.name,
        phone=cust.phone,
        email=cust.email,
        address=cust.address,
        outstanding_balance=cust.outstanding_balance
    )
    db.add(new_c)
    db.commit()
    db.refresh(new_c)
    return {
        "id": new_c.id,
        "name": new_c.name,
        "phone": new_c.phone,
        "email": new_c.email,
        "address": new_c.address,
        "outstanding_balance": new_c.outstanding_balance,
        "created_at": new_c.created_at,
        "total_spent": 0.0,
        "total_orders": 0
    }

@router.put("/{customer_id}", response_model=schemas.CustomerResponse)
def update_customer(
    customer_id: int,
    cust_update: schemas.CustomerCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    c = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")

    for field, val in cust_update.model_dump().items():
        setattr(c, field, val)

    db.commit()
    db.refresh(c)
    total_spent = sum(s.total_amount for s in c.sales)
    return {
        "id": c.id,
        "name": c.name,
        "phone": c.phone,
        "email": c.email,
        "address": c.address,
        "outstanding_balance": c.outstanding_balance,
        "created_at": c.created_at,
        "total_spent": round(total_spent, 2),
        "total_orders": len(c.sales)
    }
