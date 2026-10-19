import { utils, write } from "xlsx";
import { describe, expect, it } from "vitest";
import { fileProblem, readSpreadsheet } from "./spreadsheet";

const toArrayBuffer = (bytes: Uint8Array) => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

describe("fileProblem", () => {
  it("accepts .csv, .xlsx and .xls up to 10 MB", () => {
    expect(fileProblem({ name: "quiz.XLSX", size: 1000 })).toBe("");
    expect(fileProblem({ name: "quiz.pdf", size: 1000 })).toBe("“quiz.pdf” isn’t a .csv, .xlsx or .xls file.");
    expect(fileProblem({ name: "quiz.csv", size: 11 * 1048576 })).toBe("“quiz.csv” is 11.0 MB. The limit is 10 MB.");
    expect(fileProblem({ name: "quiz.csv", size: 0 })).toBe("“quiz.csv” is empty.");
  });
});

describe("readSpreadsheet", () => {
  it("reads a CSV, keeping accents and quoted commas", () => {
    const csv = 'Question,Answer\n"Where is Lamu, Kenya?",Coast\nCafé owner?,Zoë\n';
    expect(readSpreadsheet(toArrayBuffer(new TextEncoder().encode(csv)), "quiz.csv")).toEqual([
      { name: "Sheet1", rows: [["Question", "Answer"], ["Where is Lamu, Kenya?", "Coast"], ["Café owner?", "Zoë"]] },
    ]);
  });

  it("reads every non-empty sheet of a workbook and never runs formulas", () => {
    const workbook = utils.book_new();
    const sheet = utils.aoa_to_sheet([["Question", "Answer"], ["2 + 2?", 4]]);
    sheet.B3 = { t: "n", f: "SUM(B2,B2)", v: 8 };
    sheet["!ref"] = "A1:B3";
    utils.book_append_sheet(workbook, sheet, "Round 1");
    utils.book_append_sheet(workbook, utils.aoa_to_sheet([[""]]), "Empty");
    const bytes = write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;

    const sheets = readSpreadsheet(bytes, "quiz.xlsx");

    expect(sheets.map((item) => item.name)).toEqual(["Round 1"]);
    expect(sheets[0].rows).toEqual([["Question", "Answer"], ["2 + 2?", "4"], ["", "8"]]);
  });
});
