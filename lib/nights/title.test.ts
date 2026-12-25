import { describe, expect, it } from "vitest";
import { defaultNightTitle } from "./title";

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
