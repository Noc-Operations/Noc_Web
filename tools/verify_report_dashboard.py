from pathlib import Path

from openpyxl import load_workbook


OUTPUT = Path(r"C:\Users\Admin\Desktop\network-monitoring-system\outputs\End of Shift Report 11.06.2026 Night Shift - EM Dashboard.xlsx")


def main():
    wb = load_workbook(OUTPUT, data_only=False)
    ws = wb["Dashboard"]
    formulas = []
    bad_refs = []
    for row in ws.iter_rows():
        for cell in row:
            if isinstance(cell.value, str) and cell.value.startswith("="):
                formulas.append(cell.coordinate)
                if "#REF!" in cell.value or "#VALUE!" in cell.value or "#NAME?" in cell.value:
                    bad_refs.append((cell.coordinate, cell.value))
    print({
        "sheets": wb.sheetnames,
        "dashboard_range": ws.calculate_dimension(),
        "formula_count": len(formulas),
        "chart_count": len(ws._charts),
        "bad_refs": bad_refs,
        "sample_values": {
            "title": ws["A1"].value,
            "em_kpi": ws["A5"].value,
            "access_kpi": ws["C5"].value,
            "first_section": ws["A13"].value,
            "first_reason": ws["H13"].value,
        },
    })


if __name__ == "__main__":
    main()
