import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const inputPath = "C:/Users/Admin/Downloads/End of Shift Report 11.06.2026 Night Shift.xlsx";
const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);

const sheets = [
  ["ws/5ncp91", "EM Report"],
  ["ws/2fru2t", "Shift Handover"],
  ["ws/v0mlwn", "Access Requests"],
  ["ws/vu43sj", "Deployment"],
  ["ws/ve2xtr", "Armed Security"],
  ["ws/aqksnc", "Vandalism Report"],
  ["ws/sc273v", "JV"],
];

for (const [sheetId, name] of sheets) {
  const regions = await workbook.inspect({
    kind: "region",
    sheetId,
    tableMaxRows: 8,
    tableMaxCols: 12,
    tableMaxCellChars: 80,
    maxChars: 5000,
    summary: `Preview ${name}`,
  });
  console.log(`\n## ${name}\n${regions.ndjson}`);
}
