from collections import Counter
from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.chart import BarChart, PieChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side


INPUT = Path(r"C:\Users\Admin\Downloads\End of Shift Report 11.06.2026 Night Shift.xlsx")
OUTPUT_DIR = Path(r"C:\Users\Admin\Desktop\network-monitoring-system\outputs")
OUTPUT = OUTPUT_DIR / "End of Shift Report 11.06.2026 Night Shift - EM Dashboard.xlsx"


MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
]


def sheet_ref(sheet_name: str, address: str) -> str:
    return f"'{sheet_name}'!{address}"


def count_nonblank_formula(sheet_name: str, col: str = "A", start: int = 2, end: int = 10000) -> str:
    return f"=COUNTA({sheet_ref(sheet_name, f'{col}{start}:{col}{end}')})"


def top_values(ws, col_idx: int, start_row: int = 2, limit: int = 8) -> list[str]:
    counts = Counter()
    for row in ws.iter_rows(min_row=start_row, min_col=col_idx, max_col=col_idx, values_only=True):
        value = row[0]
        if value is None:
            continue
        text = str(value).strip()
        if text and text.upper() != "N/A":
            counts[text] += 1
    return [name for name, _ in counts.most_common(limit)]


def workbook_month(wb) -> int:
    ws = wb["EM Report"]
    dates = []
    for row in ws.iter_rows(min_row=2, min_col=12, max_col=12, values_only=True):
        value = row[0]
        if isinstance(value, datetime):
            dates.append(value)
    if dates:
        return Counter(d.month for d in dates).most_common(1)[0][0]
    return datetime.now().month


def access_month_count_formula(month_num: int) -> str:
    date_range = sheet_ref("Access Requests", "$C$2:$C$10000")
    return (
        f'=SUMPRODUCT(--(IFERROR(MONTH({date_range}),'
        f'IFERROR(MONTH(DATEVALUE({date_range})),0))={month_num}))'
    )


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    wb = load_workbook(INPUT)

    if "Dashboard" in wb.sheetnames:
        del wb["Dashboard"]
    dash = wb.create_sheet("Dashboard", 0)

    wb.calculation.fullCalcOnLoad = True
    wb.calculation.forceFullCalc = True

    current_month_num = workbook_month(wb)
    current_month_name = MONTHS[current_month_num - 1]
    em_regions = top_values(wb["EM Report"], 28, limit=10)
    em_causes = top_values(wb["EM Report"], 25, limit=8)
    em_techs = top_values(wb["EM Report"], 29, limit=8)
    em_soc = top_values(wb["EM Report"], 7, limit=8)
    deploy_regions = top_values(wb["Deployment"], 3, limit=20)

    colors = {
        "dark": "1F4E5F",
        "teal": "0F766E",
        "green": "16A34A",
        "amber": "F59E0B",
        "red": "DC2626",
        "blue": "2563EB",
        "light": "EAF3F3",
        "pale": "F8FAFC",
        "line": "D9E2E7",
    }

    title_fill = PatternFill("solid", fgColor=colors["dark"])
    section_fill = PatternFill("solid", fgColor=colors["light"])
    pale_fill = PatternFill("solid", fgColor=colors["pale"])
    border = Border(bottom=Side(style="thin", color=colors["line"]))
    white_font = Font(color="FFFFFF", bold=True)
    title_font = Font(color="FFFFFF", bold=True, size=16)
    section_font = Font(color=colors["dark"], bold=True, size=12)
    label_font = Font(color="334155", bold=True)
    value_font = Font(color=colors["dark"], bold=True, size=18)

    dash.merge_cells("A1:L2")
    dash["A1"] = "EM Report Dashboard"
    dash["A1"].fill = title_fill
    dash["A1"].font = title_font
    dash["A1"].alignment = Alignment(horizontal="center", vertical="center")
    dash["A3"] = "Dashboard month"
    dash["B3"] = current_month_name
    dash["D3"] = "Source"
    dash["E3"] = INPUT.name
    for cell in ("A3", "D3"):
        dash[cell].font = label_font
    dash["B3"].font = Font(color=colors["dark"], bold=True)
    dash["E3"].font = Font(color="475569", italic=True)

    kpis = [
        ("A5", "Total EM records", count_nonblank_formula("EM Report", "B"), colors["teal"]),
        ("C5", "OOS", f'=COUNTIF({sheet_ref("EM Report", "H2:H10000")},"OOS")', colors["red"]),
        ("E5", "NOOS", f'=COUNTIF({sheet_ref("EM Report", "H2:H10000")},"NOOS")', colors["green"]),
        ("G5", "Regions affected", f'=COUNTA(UNIQUE(FILTER({sheet_ref("EM Report", "AB2:AB10000")},{sheet_ref("EM Report", "AB2:AB10000")}<>"")))', colors["blue"]),
        ("I5", "Sites affected list", f'=COUNTA({sheet_ref("EM Report", "W2:W10000")})', colors["amber"]),
        ("K5", "Shift handovers", count_nonblank_formula("Shift Handover", "A", 2, 1000), colors["dark"]),
    ]
    for start_cell, label, formula, color in kpis:
        col = dash[start_cell].column
        dash.merge_cells(start_row=5, start_column=col, end_row=5, end_column=col + 1)
        dash.merge_cells(start_row=6, start_column=col, end_row=7, end_column=col + 1)
        dash.cell(5, col).value = label
        dash.cell(6, col).value = formula
        dash.cell(5, col).fill = PatternFill("solid", fgColor=color)
        dash.cell(5, col).font = white_font
        dash.cell(5, col).alignment = Alignment(horizontal="center")
        dash.cell(6, col).font = value_font
        dash.cell(6, col).alignment = Alignment(horizontal="center", vertical="center")
        for row in range(5, 8):
            for c in range(col, col + 2):
                dash.cell(row, c).border = border

    sections = {
        "A10": "EM by Region",
        "D10": "Top EM Alarm Causes",
        "G10": "EM by Technician",
        "J10": "EM by SOC",
        "A24": "EM Status",
        "D24": "Other Report Numbers",
        "G24": "Deployments by Region",
        "J24": "Access Requests by Month",
    }
    for cell, text in sections.items():
        dash[cell] = text
        dash[cell].font = section_font

    def write_count_table(start_row, start_col, headers, names, formula_col, source_sheet, source_range):
        dash.cell(start_row, start_col).value = headers[0]
        dash.cell(start_row, start_col + 1).value = headers[1]
        for idx, name in enumerate(names, start=start_row + 1):
            escaped = name.replace('"', '""')
            dash.cell(idx, start_col).value = name
            dash.cell(idx, start_col + 1).value = f'=COUNTIF({sheet_ref(source_sheet, source_range)},"{escaped}")'

    write_count_table(12, 1, ["Region", "EM records"], em_regions, 2, "EM Report", "AB2:AB10000")
    write_count_table(12, 4, ["Cause", "Count"], em_causes, 5, "EM Report", "Y2:Y10000")
    write_count_table(12, 7, ["Technician", "EM records"], em_techs, 8, "EM Report", "AC2:AC10000")
    write_count_table(12, 10, ["SOC", "EM records"], em_soc, 11, "EM Report", "G2:G10000")

    dash["A26"] = "Status"
    dash["B26"] = "Count"
    for idx, status in enumerate(["OOS", "NOOS"], start=27):
        dash.cell(idx, 1).value = status
        dash.cell(idx, 2).value = f'=COUNTIF({sheet_ref("EM Report", "H2:H10000")},"{status}")'

    other_rows = [
        ("Total deployments", count_nonblank_formula("Deployment", "A", 2, 1000)),
        ("Total vandalism cases", count_nonblank_formula("Vandalism Report", "A", 2, 1000)),
        (f"Vandalism in {current_month_name}", f'=COUNTIF({sheet_ref("Vandalism Report", "J2:J1000")},"{current_month_name}")'),
        ("Shift handovers available", count_nonblank_formula("Shift Handover", "A", 2, 1000)),
    ]
    dash["D26"] = "Metric"
    dash["E26"] = "Value"
    for idx, (metric, formula) in enumerate(other_rows, start=27):
        dash.cell(idx, 4).value = metric
        dash.cell(idx, 5).value = formula

    dash["G26"] = "Region"
    dash["H26"] = "Deployments"
    for idx, region in enumerate(deploy_regions, start=27):
        escaped = region.replace('"', '""')
        dash.cell(idx, 7).value = region
        dash.cell(idx, 8).value = f'=COUNTIF({sheet_ref("Deployment", "C2:C1000")},"{escaped}")'

    dash["J26"] = "Month"
    dash["K26"] = "Access requests"
    for idx, month in enumerate(MONTHS, start=27):
        dash.cell(idx, 10).value = month
        dash.cell(idx, 11).value = access_month_count_formula(idx - 26)

    header_rows = [12, 26]
    for row in header_rows:
        for col in range(1, 12):
            cell = dash.cell(row, col)
            if cell.value:
                cell.fill = section_fill
                cell.font = label_font
                cell.border = border
                cell.alignment = Alignment(horizontal="center")

    for row in dash.iter_rows(min_row=10, max_row=42, min_col=1, max_col=12):
        for cell in row:
            if cell.value is not None:
                cell.border = border
                cell.alignment = Alignment(vertical="center", wrap_text=True)
                if cell.row not in header_rows and cell.row not in (10, 24):
                    cell.fill = pale_fill

    widths = {
        "A": 22,
        "B": 12,
        "C": 4,
        "D": 26,
        "E": 12,
        "F": 4,
        "G": 22,
        "H": 12,
        "I": 4,
        "J": 22,
        "K": 14,
        "L": 4,
    }
    for col, width in widths.items():
        dash.column_dimensions[col].width = width
    for row in range(1, 44):
        dash.row_dimensions[row].height = 22
    dash.row_dimensions[1].height = 28
    dash.sheet_view.showGridLines = False
    dash.freeze_panes = "A10"

    region_chart = BarChart()
    region_chart.type = "bar"
    region_chart.style = 10
    region_chart.title = "EM Records by Region"
    region_chart.add_data(Reference(dash, min_col=2, min_row=12, max_row=12 + len(em_regions)), titles_from_data=True)
    region_chart.set_categories(Reference(dash, min_col=1, min_row=13, max_row=12 + len(em_regions)))
    region_chart.height = 8
    region_chart.width = 14
    dash.add_chart(region_chart, "A43")

    status_chart = PieChart()
    status_chart.title = "EM OOS / NOOS"
    status_chart.add_data(Reference(dash, min_col=2, min_row=26, max_row=28), titles_from_data=True)
    status_chart.set_categories(Reference(dash, min_col=1, min_row=27, max_row=28))
    status_chart.dataLabels = DataLabelList()
    status_chart.dataLabels.showPercent = True
    status_chart.height = 7
    status_chart.width = 9
    dash.add_chart(status_chart, "D43")

    access_chart = BarChart()
    access_chart.type = "col"
    access_chart.style = 11
    access_chart.title = "Access Requests by Month"
    access_chart.add_data(Reference(dash, min_col=11, min_row=26, max_row=38), titles_from_data=True)
    access_chart.set_categories(Reference(dash, min_col=10, min_row=27, max_row=38))
    access_chart.height = 8
    access_chart.width = 16
    dash.add_chart(access_chart, "G43")

    wb.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    main()
