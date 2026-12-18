# AutoStock – Smart Car Accessories & Auto Parts Inventory Management System

AutoStock is a complete, professional, high-performance automotive inventory management web application engineered specifically for car accessories and auto parts shops.

### Theme Colors:
- `--dark-navy`: `#131B2B`
- `--steel-blue`: `#2F4A63`
- `--teal-blue`: `#5B91A3`
- `--mint-green`: `#CFEAE0`

---

## Key Features

1. **Dashboard Analytics & KPIs**:
   - Total Products, Inventory Quantity, Inventory Cost Valuation, Retail Valuation.
   - Real-time Today's Sales, Monthly Revenue, Gross Profit with margin percentage.
   - Interactive charts: Monthly Sales Trend (AreaChart), Category Distribution (Donut Chart), Top Selling Products (BarChart), and Fast vs Slow moving velocity.
   - Immediate Low Stock & Out of Stock warning banners.

2. **5-Level Product Category Hierarchy & Custom Categories**:
   - **Level 1: Small Accessories** (Seat Covers, Floor Mats, Phone Holders, USB Chargers, Car Perfumes, Microfiber Cloths, Steering Covers, Dashboard Accessories)
   - **Level 2: Medium Accessories** (LED Lights, Fog Lights, Horns, Speakers, Amplifiers, Wipers, Car Alarms, Door Visors)
   - **Level 3: Mechanical Parts** (Brake Pads, Brake Discs, Spark Plugs, Oil Filters, Air Filters, Fuel Pumps, Shock Absorbers, Radiators, Belts, Water Pumps)
   - **Level 4: Major Automotive Parts** (Engine Assembly, Gearbox, Alternator, Starter Motor, Steering Rack, Suspension Assembly, Bumpers, Doors, Bonnet)
   - **Level 5: Premium Accessories** (Android Multimedia Systems, GPS Trackers, 360 Degree Cameras, Alloy Wheels, Turbochargers, Performance Exhausts, Advanced LED Systems)
   - Custom category and subcategory creation supported.

3. **Product Catalog & Inventory Management**:
   - Fields: Product ID, Name, Category, Subcategory, Brand, Part Number, OEM Number, Purchase Price, Selling Price, Available Quantity, Minimum Stock, Maximum Stock, Supplier, Warehouse Location (Aisle-Shelf-Bin), Warranty, Condition (New, Refurbished, Used OEM), Expiry Date, Barcode, Image.
   - Full CRUD, search, category filter, brand filter, stock status tabs (In Stock, Low Stock, Out of Stock), and sorting.
   - Product details specification drawer and vehicle compatibility links.

4. **Vehicle Compatibility Module**:
   - Supports Toyota, Honda, Suzuki, Hyundai, Kia, Nissan, Mitsubishi, BMW, Mercedes-Benz, Audi, and custom brands.
   - 4-Step Interactive Vehicle Selector Wizard:
     1. Car Brand → 2. Car Model → 3. Manufacturing Year → 4. Engine & Transmission
   - Cross-references verified compatible parts and accessories.

5. **Inventory & Warehouse Operations**:
   - Real-time stock movement ledger (STOCK_IN, STOCK_OUT, SALE, PURCHASE_RECEIPT, ADJUSTMENT, DAMAGE).
   - Stock in/out adjustment modal with reason tracking.
   - Interactive warehouse shelf and bin location mapping (Aisle-Shelf-Bin).

6. **High-Speed Point of Sale (POS) System**:
   - Catalog browsing, keyword search, and simulated barcode scanning.
   - Shopping cart with real-time stock limits.
   - Subtotal, discounts ($ amount), configurable sales tax (5%), and grand total.
   - Customer account assignment or guest walk-in checkout.
   - Multiple payment methods: Cash, Card, Bank Transfer.
   - Automatically deducts stock from inventory and records gross profit.
   - Formatted printable invoice receipt modal.

7. **Procurement & Purchase Orders (PO)**:
   - Create purchase orders, choose supplier, add line items with unit costs.
   - "Receive PO" workflow that automatically restocks inventory and logs stock movement.

8. **Supplier & Customer Management**:
   - Supplier directory with ratings, terms, and purchase history.
   - Customer directory with lifetime spend, orders, and credit balances.

9. **Demand & Restock Analytics**:
   - **Run-Rate Consumption**: 7, 15, and 30-day forward demand projections computed from moving-average sales velocity.
   - **Turnover Segmentation**: Groups products into Fast Moving, Medium Moving, and Slow Moving.
   - **Stock Depletion Predictor**: Computes expected days of stock remaining for proactive restocking.
   - **Restocking Formulas**: Recommends safety stock replenishment quantities:
     `Reorder Qty = (Avg Daily Sales × Supplier Lead Time) + Safety Stock - Current Stock - Pending Orders`.
   - **Anomaly Detection**: Highlights unusual sales volume spikes and irregular deviations.

10. **Reports & Exports**:
    - Generates Excel (`.xlsx` using `openpyxl`) and PDF (`.pdf` using `reportlab`) downloads for:
      - Inventory Report
      - Low Stock Alert Report
      - Sales Register Report
      - Gross Profit Report
      - AI Forecast Report
      - Purchase Orders Report
      - Supplier Report
      - Product Performance Report

12. **Authentication & Role-Based Access Control (RBAC)**:
    - JWT authentication with secure password hashing.
    - Preconfigured user roles:
      - **Admin**: `admin@autostock.ai` (Password: `admin123`) - Full system control.
      - **Manager**: `manager@autostock.ai` (Password: `manager123`) - Inventory, pricing, POS, purchases.
      - **Staff**: `staff@autostock.ai` (Password: `staff123`) - POS sales and search inquiries.
    - One-click demo login buttons on the sign-in screen.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React, Recharts, Axios, Vite.
- **Backend**: Python 3.14, FastAPI, SQLAlchemy ORM, Uvicorn, Pydantic, Python-Jose (JWT), Passlib.
- **Database**: SQLite (`autostock.db`).
- **Analytics Engine**: Moving Average Run-Rates, Safety Stock Replenishment, Turnover Velocity, IsolationForest.
- **Reporting**: ReportLab (PDF generation) and OpenPyXL (Excel generation).

---

## How to Run

### Method 1: All-in-One Launcher (Windows)
Double-click `start_all.bat` in the project root folder.
This will start both backend and frontend servers automatically in separate windows.

### Method 2: Manual Start
1. **Start Backend**:
   ```bash
   cd backend
   python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```
   - API Server: `http://localhost:8000`
   - Interactive Swagger Docs: `http://localhost:8000/docs`

2. **Start Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```
   - Web App UI: `http://localhost:5173`

---

## Preloaded Demonstration Data
The system automatically initializes and seeds:
- 25+ realistic automotive parts (Brembo Ceramic Brake Pads, Denso Iridium Spark Plugs, Mobil 1 Filters, Philips LED Lights, Pioneer Touchscreens, Garrett Turbochargers, Sparco Seat Covers, etc.)
- 12 verified vehicle models (Toyota Corolla, Camry, Honda Civic, CR-V, Suzuki Swift, BMW 3 Series, etc.)
- 7 suppliers with payment terms and performance ratings.
- 5 customer accounts with purchase histories.
- 90 days of synthetic sales transactions for instant, accurate machine learning training.
