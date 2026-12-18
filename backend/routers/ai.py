from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import schemas
import auth
import ml_engine

router = APIRouter(prefix="/api/ai", tags=["Demand & Restock Analytics"])

@router.get("/forecast", response_model=List[schemas.DemandForecastItem])
def get_demand_forecast(db: Session = Depends(get_db)):
    results = ml_engine.train_and_forecast_demand(db)
    return results

@router.get("/anomalies", response_model=List[schemas.AnomalyItem])
def get_anomalies(db: Session = Depends(get_db)):
    anomalies = ml_engine.detect_sales_anomalies(db)
    return anomalies

@router.get("/clusters")
def get_clustering_overview(db: Session = Depends(get_db)):
    forecasts = ml_engine.train_and_forecast_demand(db)
    fast = [f for f in forecasts if f["velocity_cluster"] == "Fast Moving"]
    medium = [f for f in forecasts if f["velocity_cluster"] == "Medium Moving"]
    slow = [f for f in forecasts if f["velocity_cluster"] == "Slow Moving"]

    return {
        "fast_moving_count": len(fast),
        "medium_moving_count": len(medium),
        "slow_moving_count": len(slow),
        "fast_moving": fast,
        "medium_moving": medium,
        "slow_moving": slow
    }
