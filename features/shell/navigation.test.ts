import { describe, expect, it } from "vitest";
import { isCurrentSection, NAV_ITEMS } from "./navigation";

describe("isCurrentSection", () => {
  it("matches the section and the pages inside it", () => {
    expect(isCurrentSection("/plan", "/plan")).toBe(true);
    expect(isCurrentSection("/plan/abc", "/plan")).toBe(true);
  });

  it("doesn't match other sections", () => {
    expect(isCurrentSection("/live", "/plan")).toBe(false);
    expect(isCurrentSection("/planx", "/plan")).toBe(false);
  });
});

describe("NAV_ITEMS", () => {
  it("puts Questions between Go live and Past quizzes", () => {
    const labels = NAV_ITEMS.map((item) => item.label);
    expect(labels.indexOf("Questions")).toBe(labels.indexOf("Go live") + 1);
    expect(labels.indexOf("Past quizzes")).toBe(labels.indexOf("Questions") + 1);
    expect(NAV_ITEMS.find((item) => item.label === "Questions")?.href).toBe("/questions");
  });
});
