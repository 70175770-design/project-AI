import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
import models
from seed_data import seed_database

# Import routers
from routers import (
    auth,
    products,
    categories,
    vehicles,
    inventory,
    sales,
    purchases,
    suppliers,
    customers,
    ai,
    assistant,
    reports,
    dashboard,
    notifications
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist and seed demo database
    Base.metadata.create_all(bind=engine)
    try:
        seed_database()
    except Exception as e:
        print(f"Database seed note: {e}")
    yield

app = FastAPI(
    title="AutoStock AI – Smart Automotive Inventory & Store System",
    description="Professional AI-powered automotive parts and accessories inventory & shopping platform backend.",
    version="2.0.0",
    lifespan=lifespan
)

# Enable CORS for local dev servers
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(products.router)
app.include_router(categories.router)
app.include_router(vehicles.router)
app.include_router(inventory.router)
app.include_router(sales.router)
app.include_router(purchases.router)
app.include_router(suppliers.router)
app.include_router(customers.router)
app.include_router(ai.router)
app.include_router(assistant.router)
app.include_router(reports.router)
app.include_router(dashboard.router)
app.include_router(notifications.router)

@app.get("/")
@app.get("/api")
@app.get("/api/health")
def root():
    return {
        "system": "AutoStock",
        "status": "Online",
        "message": "Smart Car Accessories & Auto Parts Inventory Management API",
        "docs_url": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
