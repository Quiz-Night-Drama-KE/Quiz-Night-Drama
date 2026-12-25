import { describe, expect, it } from "vitest";
import { csvCell, resultsFileName, sheetNames, toCsv } from "./resultsSheet";

describe("CSV", () => {
  it("quotes commas, quotes and line breaks, keeps - as is and guards formulas", () => {
    expect(csvCell('Say "hi", then\ngo')).toBe('"Say ""hi"", then\ngo"');
    expect(csvCell("April 18, 2020")).toBe('"April 18, 2020"');
    expect(csvCell("-")).toBe("-");
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvCell(-3)).toBe("-3");
    expect(toCsv([["a", 1], ["b", ""]])).toBe("a,1\r\nb,\r\n");
  });
});

describe("names", () => {
  it("names files by date and title", () => {
    expect(resultsFileName({ title: "Fri: trivia?", nightDate: "2026-11-20" }, "csv")).toBe("2026-11-20 Fri trivia results.csv");
  });

  it("keeps sheet names short, valid and unique", () => {
    const names = sheetNames([
      { title: "A very long quiz night title [special]", nightDate: "2026-11-20" },
      { title: "A very long quiz night title [special]", nightDate: "2026-11-20" },
      { title: "x/y", nightDate: "2026-11-13" },
    ]);
    expect(names.every((name) => name.length <= 31 && !/[\\/?*[\]:]/.test(name))).toBe(true);
    expect(new Set(names).size).toBe(3);
    expect(names[1]).toMatch(/\(2\)$/);
  });
});
