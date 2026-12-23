import { nightSheetNames, resultsFileName, toCsv, type SheetCell } from "@/lib/nights/resultsSheet";
import type { NightSheet } from "./exportActions";

/** xlsx: every sheet in one workbook. csv: the MyQuiz layout. csvStandings: standings by round. */
export type ExportFormat = "xlsx" | "csv" | "csvStandings";

/** Saves a file through the browser. */
function save(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** One workbook with Results (MyQuiz layout), Standings and Questions sheets for each night. */
export async function workbookBlob(sheets: NightSheet[]): Promise<Blob> {
  const { utils, write } = await import("xlsx");
  const book = utils.book_new();
  const names = nightSheetNames(sheets);
  sheets.forEach((sheet, index) => {
    utils.book_append_sheet(book, utils.aoa_to_sheet(sheet.rows), names[index].results);
    utils.book_append_sheet(book, utils.aoa_to_sheet(sheet.standingsRows), names[index].standings);
    utils.book_append_sheet(book, utils.aoa_to_sheet(sheet.questionRows), names[index].questions);
  });
  const bytes = write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

/** A night's CSV, with a byte-order mark so Excel reads accents correctly. */
export function csvBlob(sheet: NightSheet, kind: "results" | "standings" = "results"): Blob {
  const rows: SheetCell[][] = kind === "standings" ? sheet.standingsRows : sheet.rows;
  return new Blob(["﻿", toCsv(rows)], { type: "text/csv;charset=utf-8" });
}

/**
 * Excel: one file, three sheets per night. CSV: one file per night, saved one after another (the browser
 * may ask to allow several downloads).
 */
export async function saveResults(sheets: NightSheet[], format: ExportFormat): Promise<void> {
  if (format === "xlsx") {
    const name = sheets.length === 1 ? resultsFileName(sheets[0], "xlsx") : `Quiz Night Drama results (${sheets.length} nights).xlsx`;
    save(await workbookBlob(sheets), name);
    return;
  }
  for (const [index, sheet] of sheets.entries()) {
    if (index) await new Promise((resolve) => setTimeout(resolve, 400));
    const kind = format === "csvStandings" ? "standings" : "results";
    save(csvBlob(sheet, kind), resultsFileName(sheet, "csv", kind));
  }
}
