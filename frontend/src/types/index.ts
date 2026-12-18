export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: 'admin' | 'manager' | 'staff';
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  level: number;
  description?: string;
  subcategories: Subcategory[];
}

export interface Subcategory {
  id: number;
  category_id: number;
  name: string;
  description?: string;
}

export interface Brand {
  id: number;
  name: string;
  country?: string;
  description?: string;
}

export interface Vehicle {
  id: number;
  brand: string;
  model: string;
  manufacturing_year: number;
  engine_capacity?: string;
  engine_type?: string;
  transmission?: string;
}

export interface ProductCompatibility {
  id: number;
  notes?: string;
  vehicle: Vehicle;
}

export interface Product {
  id: number;
  product_name: string;
  category_id: number;
  subcategory_id?: number;
  brand_id?: number;
  part_number: string;
  oem_number?: string;
  purchase_price: number;
  selling_price: number;
  available_quantity: number;
  minimum_stock: number;
  maximum_stock: number;
  supplier_id?: number;
  warehouse_location?: string;
  warranty?: string;
  product_condition: string;
  expiry_date?: string;
  barcode?: string;
  product_image?: string;
  description?: string;
  date_added: string;
  category_name?: string;
  subcategory_name?: string;
  brand_name?: string;
  supplier_name?: string;
  compatibilities: ProductCompatibility[];
}

export interface Supplier {
  id: number;
  name: string;
  company: string;
  phone: string;
  email: string;
  address?: string;
  supplied_categories?: string;
  payment_terms?: string;
  rating?: number;
  created_at: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  outstanding_balance: number;
  created_at: string;
  total_spent?: number;
  total_orders?: number;
}

export interface SaleItem {
  id: number;
  product_id: number;
  product_name: string;
  part_number: string;
  quantity: number;
  unit_price: number;
  cost_price: number;
  total_price: number;
}

export interface Sale {
  id: number;
  invoice_number: string;
  customer_id?: number;
  customer_name?: string;
  customer_phone?: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_method: string;
  notes?: string;
  created_at: string;
  items_count?: number;
  items: SaleItem[];
}

export interface PurchaseOrderItem {
  id: number;
  product_id: number;
  product_name: string;
  part_number: string;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost: number;
  total_cost: number;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  supplier_id: number;
  supplier_name?: string;
  status: 'PENDING' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';
  total_amount: number;
  notes?: string;
  created_at: string;
  received_at?: string;
  items: PurchaseOrderItem[];
}

export interface StockMovement {
  id: number;
  product_id: number;
  product_name: string;
  movement_type: 'STOCK_IN' | 'STOCK_OUT' | 'SALE' | 'PURCHASE_RECEIPT' | 'ADJUSTMENT' | 'DAMAGE';
  quantity: number;
  previous_quantity: number;
  new_quantity: number;
  reason?: string;
  reference_id?: string;
  created_at: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  is_read: boolean;
  reference_id?: string;
  created_at: string;
}

export interface DemandForecastItem {
  product_id: number;
  product_name: string;
  part_number: string;
  category: string;
  current_stock: number;
  avg_daily_sales: number;
  forecast_7d: number;
  forecast_15d: number;
  forecast_30d: number;
  velocity_cluster: 'Fast Moving' | 'Medium Moving' | 'Slow Moving';
  days_of_stock_remaining: number;
  suggested_reorder_qty: number;
  confidence_score: number;
}

export interface AnomalyItem {
  date: string;
  product_id: number;
  product_name: string;
  quantity_sold: number;
  expected_range: string;
  deviation_score: number;
  anomaly_type: string;
  alert_level: string;
}

export interface DashboardData {
  kpis: {
    total_products: number;
    total_inventory_qty: number;
    total_inventory_value: number;
    retail_value: number;
    today_sales: number;
    monthly_revenue: number;
    gross_profit: number;
    profit_margin: number;
    low_stock_count: number;
    out_of_stock_count: number;
  };
  charts: {
    sales_trend: { month: string; revenue: number }[];
    categories: { name: string; value: number; stock: number }[];
    top_selling: { name: string; sold: number; revenue: number }[];
    velocity: { name: string; count: number }[];
  };
}
