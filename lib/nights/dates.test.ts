import { describe, expect, it } from "vitest";
import { formatLongDate, nextQuizDate } from "./dates";

describe("nextQuizDate", () => {
  it("is today when today is a Wednesday or Friday", () => {
    expect(nextQuizDate(new Date(2026, 9, 21))).toBe("2026-10-21");
    expect(nextQuizDate(new Date(2026, 9, 23))).toBe("2026-10-23");
  });

  it("is the next Wednesday or Friday otherwise", () => {
    expect(nextQuizDate(new Date(2026, 9, 18))).toBe("2026-10-21");
    expect(nextQuizDate(new Date(2026, 9, 22))).toBe("2026-10-23");
    expect(nextQuizDate(new Date(2026, 9, 24))).toBe("2026-10-28");
  });

  it("crosses month and year ends", () => {
    expect(nextQuizDate(new Date(2026, 11, 31))).toBe("2027-01-01");
  });
});

describe("formatLongDate", () => {
  it("writes the full date", () => {
    expect(formatLongDate("2026-10-21")).toBe("Wednesday 21 October 2026");
  });

  it("says when there's no date", () => {
    expect(formatLongDate(null)).toBe("No date set");
  });
});
