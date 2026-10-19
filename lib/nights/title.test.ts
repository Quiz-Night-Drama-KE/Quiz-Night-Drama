import { describe, expect, it } from "vitest";
import { defaultNightTitle, nightSummary } from "./title";

describe("defaultNightTitle", () => {
  it("combines the venue and the date", () => {
    expect(defaultNightTitle("Kilimani Taproom", "2026-10-21")).toBe("Kilimani Taproom, Wed 21 Oct 2026");
  });

  it("trims the venue", () => {
    expect(defaultNightTitle("  Kilimani Taproom ", "2026-10-23")).toBe("Kilimani Taproom, Fri 23 Oct 2026");
  });

  it("uses 'Quiz night' when there's no venue yet", () => {
    expect(defaultNightTitle("", "2026-10-21")).toBe("Quiz night, Wed 21 Oct 2026");
  });

  it("is just the venue when there's no date yet", () => {
    expect(defaultNightTitle("Kilimani Taproom", "")).toBe("Kilimani Taproom");
    expect(defaultNightTitle("", "")).toBe("");
  });
});

describe("nightSummary", () => {
  const night = { venue: "Pop's Diner", nightDate: "2026-10-21", roundCount: 2, questionCount: 20 };

  it("skips the venue and date when the title already has them", () => {
    expect(nightSummary({ ...night, title: "Pop's Diner, Wed 21 Oct 2026" })).toBe("2 rounds · 20 questions");
  });

  it("adds only what a custom title leaves out", () => {
    expect(nightSummary({ ...night, title: "Pop's Diner Quiz Night" })).toBe("Wed 21 Oct 2026 · 2 rounds · 20 questions");
    expect(nightSummary({ ...night, title: "Halloween special", roundCount: 1, questionCount: 1 })).toBe("Pop's Diner · Wed 21 Oct 2026 · 1 round · 1 question");
  });
});
