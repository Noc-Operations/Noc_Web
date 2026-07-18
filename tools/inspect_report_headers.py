from pathlib import Path

from openpyxl import load_workbook


INPUT = Path(r"C:\Users\Admin\Downloads\End of Shift Report 11.06.2026 Night Shift.xlsx")


def main():
    wb = load_workbook(INPUT, data_only=False)
    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        headers = [ws.cell(1, col).value for col in range(1, ws.max_column + 1)]
        print(f"## {sheet_name} rows={ws.max_row} cols={ws.max_column}")
        print(headers)
        for row in range(2, min(ws.max_row, 5) + 1):
            print([ws.cell(row, col).value for col in range(1, min(ws.max_column, 12) + 1)])
        print()


if __name__ == "__main__":
    main()
