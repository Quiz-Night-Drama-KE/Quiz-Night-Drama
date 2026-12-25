import { describe, expect, it } from "vitest";
import { dateForCopy, formatLongDate, nextQuizDate, todayInNairobi } from "./dates";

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

describe("dateForCopy", () => {
  // Fri 27 Nov 2026; quiz nights fall on the next quiz weekday from today.
  const today = new Date(2026, 10, 27);

  it("suggests the next quiz date for a copy of another night", () => {
    expect(dateForCopy("2026-10-02", today)).toBe(nextQuizDate(today));
  });

  it("skips to the following quiz date when the next one is the original's own", () => {
    const next = nextQuizDate(today);
    const copy = dateForCopy(next, today);
    expect(copy).not.toBe(next);
    expect(copy > next).toBe(true);
  });
});

describe("todayInNairobi", () => {
  it("uses the Nairobi calendar day, not UTC's", () => {
    expect(todayInNairobi(new Date("2026-12-24T22:30:00Z"))).toBe("2026-12-25");
    expect(todayInNairobi(new Date("2026-12-24T20:59:00Z"))).toBe("2026-12-24");
  });
});
