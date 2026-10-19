import { read, utils } from "xlsx";

export type Sheet = { name: string; rows: string[][] };

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_EXTENSIONS = [".csv", ".xlsx", ".xls"];
/** More rows than any real quiz has; stops a huge sheet freezing the import. */
const MAX_ROWS = 5000;

/** Checks the file before reading it. Returns a message for the host, or "" when it's fine. */
export function fileProblem(file: { name: string; size: number }): string {
  if (!ACCEPTED_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))) {
    return `“${file.name}” isn’t a .csv, .xlsx or .xls file.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `“${file.name}” is ${(file.size / 1048576).toFixed(1)} MB. The limit is 10 MB.`;
  }
  if (!file.size) return `“${file.name}” is empty.`;
  return "";
}

/**
 * Reads every non-empty sheet as rows of text. Cells give their displayed
 * values: formulas are never run, only their saved results are read.
 */
export function readSpreadsheet(data: ArrayBuffer, fileName: string): Sheet[] {
  const options = { cellFormula: false, cellHTML: false, dense: true } as const;
  // CSV is decoded as UTF-8 here, so accents survive without SheetJS's optional codepage tables.
  const workbook = fileName.toLowerCase().endsWith(".csv")
    ? read(new TextDecoder("utf-8").decode(data), { ...options, type: "string" })
    : read(data, { ...options, type: "array" });
  return workbook.SheetNames.map((name) => {
    const rows = utils
      .sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, defval: "", raw: false, blankrows: false })
      .slice(0, MAX_ROWS)
      .map((row) => row.map((cell) => String(cell ?? "")));
    return { name, rows };
  }).filter((sheet) => sheet.rows.some((row) => row.some((cell) => cell.trim())));
}
