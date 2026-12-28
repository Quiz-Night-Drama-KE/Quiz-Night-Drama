import { nightSheetNames, resultsFileName, toCsv } from "@/lib/nights/resultsSheet";
import type { NightSheet } from "./exportActions";

export type ExportFormat = "xlsx" | "csv";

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

export async function workbookBlob(sheets: NightSheet[]): Promise<Blob> {
  const { utils, write } = await import("xlsx");
  const book = utils.book_new();
  const names = nightSheetNames(sheets);
  sheets.forEach((sheet, index) => {
    utils.book_append_sheet(book, utils.aoa_to_sheet(sheet.rows), names[index].results);
    utils.book_append_sheet(book, utils.aoa_to_sheet(sheet.questionRows), names[index].questions);
  });
  const bytes = write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

// fact: Excel only reads accents in a CSV that starts with a byte-order mark.
export function csvBlob(sheet: NightSheet): Blob {
  return new Blob(["﻿", toCsv(sheet.rows)], { type: "text/csv;charset=utf-8" });
}

export async function saveResults(sheets: NightSheet[], format: ExportFormat): Promise<void> {
  if (format === "xlsx") {
    const name = sheets.length === 1 ? resultsFileName(sheets[0], "xlsx") : `Quiz Night Drama results (${sheets.length} nights).xlsx`;
    save(await workbookBlob(sheets), name);
    return;
  }
  for (const [index, sheet] of sheets.entries()) {
    if (index) await new Promise((resolve) => setTimeout(resolve, 400));
    save(csvBlob(sheet), resultsFileName(sheet, "csv"));
  }
}
