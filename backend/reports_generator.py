import io
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from sqlalchemy.orm import Session
import models
from ml_engine import train_and_forecast_demand

def generate_excel_report(db: Session, report_type: str) -> io.BytesIO:
    """Generate Excel report in memory."""
    wb = Workbook()
    ws = wb.active

    # Professional dark navy & teal styling
    header_fill = PatternFill(start_color="131B2B", end_color="131B2B", fill_type="solid")
    header_font = Font(name="Segoe UI", size=11, bold=True, color="CFEAE0")
    data_font = Font(name="Segoe UI", size=10)
    border_thin = Side(border_style="thin", color="2F4A63")
    box_border = Border(left=border_thin, right=border_thin, top=border_thin, bottom=border_thin)

    title_font = Font(name="Segoe UI", size=16, bold=True, color="131B2B")
    subtitle_font = Font(name="Segoe UI", size=10, italic=True, color="2F4A63")

    # Title block
    title_text = f"AutoStock – {report_type.replace('_', ' ').title()} Report"
    ws.append([title_text])
    ws.cell(row=1, column=1).font = title_font
    ws.append([f"AutoStock Smart Inventory Management System | Generated on {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}"])
    ws.cell(row=2, column=1).font = subtitle_font
    ws.append([])  # empty spacer row

    headers = []
    rows = []

    if report_type == "inventory":
        ws.title = "Inventory Valuation"
        headers = ["ID", "Part #", "OEM #", "Product Name", "Category", "Brand", "Cost ($)", "Selling ($)", "Qty", "Min", "Max", "Location", "Value ($)"]
        for p in db.query(models.Product).all():
            val = p.available_quantity * p.purchase_price
            rows.append([
                p.id, p.part_number, p.oem_number or "", p.product_name,
                p.category.name if p.category else "", p.brand.name if p.brand else "",
                p.purchase_price, p.selling_price, p.available_quantity,
                p.minimum_stock, p.maximum_stock, p.warehouse_location or "", val
            ])

    elif report_type == "low_stock":
        ws.title = "Low Stock Alerts"
        headers = ["Part #", "Product Name", "Category", "Current Stock", "Min Reorder Level", "Deficit", "Supplier", "Warehouse Location"]
        for p in db.query(models.Product).filter(models.Product.available_quantity <= models.Product.minimum_stock).all():
            deficit = max(0, p.minimum_stock - p.available_quantity)
            rows.append([
                p.part_number, p.product_name, p.category.name if p.category else "",
                p.available_quantity, p.minimum_stock, deficit,
                p.supplier.name if p.supplier else "N/A", p.warehouse_location or ""
            ])

    elif report_type == "sales":
        ws.title = "Sales Register"
        headers = ["Invoice #", "Date", "Customer", "Items Sold", "Subtotal ($)", "Discount ($)", "Tax ($)", "Total ($)", "Payment"]
        for s in db.query(models.Sale).order_by(models.Sale.created_at.desc()).all():
            items_qty = sum(item.quantity for item in s.items)
            rows.append([
                s.invoice_number, s.created_at.strftime("%Y-%m-%d %H:%M"),
                s.customer.name if s.customer else "Walk-in Customer",
                items_qty, s.subtotal, s.discount_amount, s.tax_amount, s.total_amount, s.payment_method
            ])

    elif report_type == "profit":
        ws.title = "Profit Analysis"
        headers = ["Invoice #", "Date", "Total Revenue ($)", "Total Cost ($)", "Gross Profit ($)", "Profit Margin %"]
        for s in db.query(models.Sale).order_by(models.Sale.created_at.desc()).all():
            total_rev = s.total_amount
            total_cost = sum(item.cost_price * item.quantity for item in s.items)
            gross_profit = total_rev - total_cost
            margin = (gross_profit / total_rev * 100) if total_rev > 0 else 0
            rows.append([
                s.invoice_number, s.created_at.strftime("%Y-%m-%d"),
                round(total_rev, 2), round(total_cost, 2), round(gross_profit, 2), f"{margin:.1f}%"
            ])

    elif report_type == "purchases":
        ws.title = "Purchase Orders"
        headers = ["PO #", "Date", "Supplier", "Status", "Total Amount ($)", "Items Count"]
        for po in db.query(models.PurchaseOrder).order_by(models.PurchaseOrder.created_at.desc()).all():
            rows.append([
                po.po_number, po.created_at.strftime("%Y-%m-%d"),
                po.supplier.company if po.supplier else "N/A",
                po.status, po.total_amount, len(po.items)
            ])

    elif report_type == "suppliers":
        ws.title = "Suppliers Directory"
        headers = ["Supplier Name", "Company", "Phone", "Email", "Categories", "Payment Terms", "Rating"]
        for sup in db.query(models.Supplier).all():
            rows.append([
                sup.name, sup.company, sup.phone, sup.email,
                sup.supplied_categories or "", sup.payment_terms or "", sup.rating
            ])

    elif report_type == "ai_forecast":
        ws.title = "AI Demand Forecast"
        headers = ["Part #", "Product Name", "Stock", "Daily Run-Rate", "7D Demand", "15D Demand", "30D Demand", "Cluster", "Days Left", "Reorder Qty", "Confidence"]
        forecasts = train_and_forecast_demand(db)
        for f in forecasts:
            rows.append([
                f["part_number"], f["product_name"], f["current_stock"],
                f["avg_daily_sales"], f["forecast_7d"], f["forecast_15d"], f["forecast_30d"],
                f["velocity_cluster"], f["days_of_stock_remaining"], f["suggested_reorder_qty"],
                f"{int(f['confidence_score'] * 100)}%"
            ])
    else:  # default product performance
        ws.title = "Product Performance"
        headers = ["Part #", "Product Name", "Available Stock", "Selling Price ($)", "Warranty", "Condition"]
        for p in db.query(models.Product).all():
            rows.append([p.part_number, p.product_name, p.available_quantity, p.selling_price, p.warranty or "", p.product_condition])

    # Append header row
    ws.append(headers)
    header_row_idx = 4
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=header_row_idx, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    # Append data rows
    for row in rows:
        ws.append(row)
        curr_row = ws.max_row
        for col_idx in range(1, len(headers) + 1):
            cell = ws.cell(row=curr_row, column=col_idx)
            cell.font = data_font
            cell.border = box_border

    # Adjust column widths
    for col in ws.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = col[0].column_letter
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output


def generate_pdf_report(db: Session, report_type: str) -> io.BytesIO:
    """Generate PDF report in memory using ReportLab."""
    output = io.BytesIO()
    doc = SimpleDocTemplate(output, pagesize=landscape(letter), rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    elements = []

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'RepTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        textColor=colors.HexColor("#0B132B"),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'RepSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        textColor=colors.HexColor("#2F4A63"),
        spaceAfter=15
    )

    title_text = f"AutoStock – {report_type.replace('_', ' ').title()} Report"
    elements.append(Paragraph(title_text, title_style))
    elements.append(Paragraph(f"AutoStock Smart Inventory Management System | Generated on {datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')}", subtitle_style))

    headers = []
    data_rows = []

    if report_type == "inventory":
        headers = ["Part #", "Product Name", "Category", "Cost ($)", "Sell ($)", "Stock", "Location"]
        for p in db.query(models.Product).limit(50).all():
            data_rows.append([
                p.part_number, p.product_name[:30], p.category.name if p.category else "",
                f"${p.purchase_price:.2f}", f"${p.selling_price:.2f}", str(p.available_quantity), p.warehouse_location or ""
            ])
    elif report_type == "low_stock":
        headers = ["Part #", "Product Name", "Current Stock", "Min Stock", "Supplier", "Location"]
        for p in db.query(models.Product).filter(models.Product.available_quantity <= models.Product.minimum_stock).all():
            data_rows.append([
                p.part_number, p.product_name[:35], str(p.available_quantity), str(p.minimum_stock),
                p.supplier.name if p.supplier else "N/A", p.warehouse_location or ""
            ])
    elif report_type == "sales":
        headers = ["Invoice #", "Date", "Customer", "Subtotal", "Total ($)", "Payment"]
        for s in db.query(models.Sale).order_by(models.Sale.created_at.desc()).limit(40).all():
            data_rows.append([
                s.invoice_number, s.created_at.strftime("%Y-%m-%d"),
                (s.customer.name if s.customer else "Walk-in")[:20],
                f"${s.subtotal:.2f}", f"${s.total_amount:.2f}", s.payment_method
            ])
    elif report_type == "ai_forecast":
        headers = ["Part #", "Product Name", "Current", "7D Pred", "15D Pred", "30D Pred", "Cluster", "Reorder"]
        forecasts = train_and_forecast_demand(db)[:40]
        for f in forecasts:
            data_rows.append([
                f["part_number"], f["product_name"][:25], str(f["current_stock"]),
                str(int(round(f["forecast_7d"]))), str(int(round(f["forecast_15d"]))), str(int(round(f["forecast_30d"]))),
                f["velocity_cluster"], str(f["suggested_reorder_qty"])
            ])
    else:  # fallback
        headers = ["Part #", "Product Name", "Available Stock", "Price ($)", "Condition"]
        for p in db.query(models.Product).limit(40).all():
            data_rows.append([p.part_number, p.product_name[:35], str(p.available_quantity), f"${p.selling_price:.2f}", p.product_condition])

    table_data = [headers] + data_rows
    t = Table(table_data, repeatRows=1)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#131B2B")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor("#CFEAE0")),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 9),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#FFFFFF"), colors.HexColor("#F8FAFC")]),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#2F4A63")),
    ]))

    elements.append(t)
    doc.build(elements)
    output.seek(0)
    return output
