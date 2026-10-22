import { describe, expect, it } from "vitest";
import { cellToIsoDate, cleanText } from "./text";

describe("cleanText", () => {
  it("collapses spaces and tidies punctuation", () => {
    expect(cleanText("  Capital   of Kenya ? ")).toBe("Capital of Kenya?");
    expect(cleanText(null)).toBe("");
  });
});

describe("cellToIsoDate", () => {
  it("reads ISO dates, written dates and nothing", () => {
    expect(cellToIsoDate("2020-04-18T00:00:00")).toBe("2020-04-18");
    expect(cellToIsoDate("18 Apr 2020")).toBe("2020-04-18");
    expect(cellToIsoDate("not a date")).toBe("");
    expect(cellToIsoDate(undefined)).toBe("");
  });
});
