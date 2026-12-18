from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr

# Auth Schemas
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    username: str
    full_name: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

class UserBase(BaseModel):
    username: str
    email: str
    full_name: str
    role: str = "staff"

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Category Schemas
class SubcategoryBase(BaseModel):
    name: str
    description: Optional[str] = None

class SubcategoryCreate(SubcategoryBase):
    category_id: int

class SubcategoryResponse(SubcategoryBase):
    id: int
    category_id: int

    class Config:
        from_attributes = True

class CategoryBase(BaseModel):
    name: str
    level: int = 1
    description: Optional[str] = None

class CategoryCreate(CategoryBase):
    pass

class CategoryResponse(CategoryBase):
    id: int
    subcategories: List[SubcategoryResponse] = []

    class Config:
        from_attributes = True

# Brand Schemas
class BrandBase(BaseModel):
    name: str
    country: Optional[str] = None
    description: Optional[str] = None

class BrandCreate(BrandBase):
    pass

class BrandResponse(BrandBase):
    id: int

    class Config:
        from_attributes = True

# Vehicle Schemas
class VehicleBase(BaseModel):
    brand: str
    model: str
    manufacturing_year: int
    engine_capacity: Optional[str] = None
    engine_type: Optional[str] = "Petrol"
    transmission: Optional[str] = "Automatic"

class VehicleCreate(VehicleBase):
    pass

class VehicleResponse(VehicleBase):
    id: int

    class Config:
        from_attributes = True

# Product Compatibility Schemas
class CompatibilityCreate(BaseModel):
    vehicle_id: int
    notes: Optional[str] = None

class CompatibilityResponse(BaseModel):
    id: int
    vehicle: VehicleResponse
    notes: Optional[str] = None

    class Config:
        from_attributes = True

# Product Schemas
class ProductBase(BaseModel):
    product_name: str
    category_id: int
    subcategory_id: Optional[int] = None
    brand_id: Optional[int] = None
    part_number: str
    oem_number: Optional[str] = None
    purchase_price: float = 0.0
    selling_price: float = 0.0
    available_quantity: int = 0
    minimum_stock: int = 5
    maximum_stock: int = 100
    supplier_id: Optional[int] = None
    warehouse_location: Optional[str] = "A1-S1-B1"
    warranty: Optional[str] = "12 Months"
    product_condition: str = "New"
    expiry_date: Optional[datetime] = None
    barcode: Optional[str] = None
    product_image: Optional[str] = None
    description: Optional[str] = None

class ProductCreate(ProductBase):
    compatible_vehicle_ids: Optional[List[int]] = []

class ProductUpdate(BaseModel):
    product_name: Optional[str] = None
    category_id: Optional[int] = None
    subcategory_id: Optional[int] = None
    brand_id: Optional[int] = None
    part_number: Optional[str] = None
    oem_number: Optional[str] = None
    purchase_price: Optional[float] = None
    selling_price: Optional[float] = None
    available_quantity: Optional[int] = None
    minimum_stock: Optional[int] = None
    maximum_stock: Optional[int] = None
    supplier_id: Optional[int] = None
    warehouse_location: Optional[str] = None
    warranty: Optional[str] = None
    product_condition: Optional[str] = None
    expiry_date: Optional[datetime] = None
    barcode: Optional[str] = None
    product_image: Optional[str] = None
    description: Optional[str] = None
    compatible_vehicle_ids: Optional[List[int]] = None

class ProductResponse(ProductBase):
    id: int
    date_added: datetime
    category_name: Optional[str] = None
    subcategory_name: Optional[str] = None
    brand_name: Optional[str] = None
    supplier_name: Optional[str] = None
    compatibilities: List[CompatibilityResponse] = []

    class Config:
        from_attributes = True

# Supplier Schemas
class SupplierBase(BaseModel):
    name: str
    company: str
    phone: str
    email: str
    address: Optional[str] = None
    supplied_categories: Optional[str] = None
    payment_terms: Optional[str] = "Net 30"
    rating: Optional[float] = 4.8

class SupplierCreate(SupplierBase):
    pass

class SupplierResponse(SupplierBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Customer Schemas
class CustomerBase(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    address: Optional[str] = None
    outstanding_balance: float = 0.0

class CustomerCreate(CustomerBase):
    pass

class CustomerResponse(CustomerBase):
    id: int
    created_at: datetime
    total_spent: Optional[float] = 0.0
    total_orders: Optional[int] = 0

    class Config:
        from_attributes = True

# POS & Sales Schemas
class SaleItemCreate(BaseModel):
    product_id: int
    quantity: int
    unit_price: float

class SaleItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    part_number: str
    quantity: int
    unit_price: float
    cost_price: float
    total_price: float

    class Config:
        from_attributes = True

class SaleCreate(BaseModel):
    customer_id: Optional[int] = None
    items: List[SaleItemCreate]
    discount_amount: float = 0.0
    tax_amount: float = 0.0
    payment_method: str = "Cash"
    notes: Optional[str] = None

class SaleResponse(BaseModel):
    id: int
    invoice_number: str
    customer_id: Optional[int] = None
    customer_name: Optional[str] = None
    subtotal: float
    discount_amount: float
    tax_amount: float
    total_amount: float
    payment_method: str
    notes: Optional[str] = None
    created_at: datetime
    items: List[SaleItemResponse] = []

    class Config:
        from_attributes = True

# Purchase Order Schemas
class PurchaseOrderItemCreate(BaseModel):
    product_id: int
    quantity_ordered: int
    unit_cost: float

class PurchaseOrderItemResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    part_number: str
    quantity_ordered: int
    quantity_received: int
    unit_cost: float
    total_cost: float

    class Config:
        from_attributes = True

class PurchaseOrderCreate(BaseModel):
    supplier_id: int
    items: List[PurchaseOrderItemCreate]
    notes: Optional[str] = None

class PurchaseOrderResponse(BaseModel):
    id: int
    po_number: str
    supplier_id: int
    supplier_name: Optional[str] = None
    status: str
    total_amount: float
    notes: Optional[str] = None
    created_at: datetime
    received_at: Optional[datetime] = None
    items: List[PurchaseOrderItemResponse] = []

    class Config:
        from_attributes = True

# Stock Movements
class StockAdjustmentCreate(BaseModel):
    product_id: int
    movement_type: str  # STOCK_IN, STOCK_OUT, ADJUSTMENT, DAMAGE
    quantity: int
    reason: str

class StockMovementResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    movement_type: str
    quantity: int
    previous_quantity: int
    new_quantity: int
    reason: Optional[str] = None
    reference_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Notifications
class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    type: str
    severity: str
    is_read: bool
    reference_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# AI Forecast Schemas
class DemandForecastItem(BaseModel):
    product_id: int
    product_name: str
    part_number: str
    category: str
    current_stock: int
    avg_daily_sales: float
    forecast_7d: float
    forecast_15d: float
    forecast_30d: float
    velocity_cluster: str  # Fast Moving, Medium Moving, Slow Moving
    days_of_stock_remaining: float
    suggested_reorder_qty: int
    confidence_score: float

class AnomalyItem(BaseModel):
    date: str
    product_id: int
    product_name: str
    quantity_sold: int
    expected_range: str
    deviation_score: float
    anomaly_type: str  # Unusual Spike, Drop
    alert_level: str

class ChatQueryRequest(BaseModel):
    question: str

class ChatQueryResponse(BaseModel):
    answer: str
    query_type: str  # low_stock, vehicle_search, fast_moving, valuation, reorder, forecast, etc.
    data: Optional[List[dict]] = None
    summary_kpis: Optional[dict] = None
