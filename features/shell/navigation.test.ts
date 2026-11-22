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
  it("lists the four destinations in the order hosts use them (no Questions page: that lives in the night plan)", () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual(["Plan", "Go live", "Venues", "Past quizzes"]);
    expect(NAV_ITEMS.find((item) => item.label === "Venues")?.href).toBe("/venues");
  });
});
