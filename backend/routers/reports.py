from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from database import get_db
import reports_generator
import auth

router = APIRouter(prefix="/api/reports", tags=["Reports & Exports"])

VALID_REPORTS = ["inventory", "sales", "profit", "purchases", "suppliers", "performance", "ai_forecast", "low_stock"]

@router.get("/excel")
def download_excel_report(
    report_type: str = Query("inventory", description="One of: inventory, sales, profit, purchases, suppliers, performance, ai_forecast, low_stock"),
    db: Session = Depends(get_db)
):
    if report_type not in VALID_REPORTS:
        raise HTTPException(status_code=400, detail=f"Invalid report type. Allowed: {VALID_REPORTS}")

    excel_stream = reports_generator.generate_excel_report(db, report_type)
    filename = f"AutoStock_{report_type}_report.xlsx"

    return StreamingResponse(
        excel_stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/pdf")
def download_pdf_report(
    report_type: str = Query("inventory", description="One of: inventory, sales, profit, purchases, suppliers, performance, ai_forecast, low_stock"),
    db: Session = Depends(get_db)
):
    if report_type not in VALID_REPORTS:
        raise HTTPException(status_code=400, detail=f"Invalid report type. Allowed: {VALID_REPORTS}")

    pdf_stream = reports_generator.generate_pdf_report(db, report_type)
    filename = f"AutoStock_{report_type}_report.pdf"

    return StreamingResponse(
        pdf_stream,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
