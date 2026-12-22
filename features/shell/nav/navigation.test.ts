import { describe, expect, it } from "vitest";
import { isCurrentSection, NAV_ITEMS } from "./navigation";

describe("isCurrentSection", () => {
  it("matches the section and the pages inside it", () => {
    expect(isCurrentSection("/nights", "/nights")).toBe(true);
    expect(isCurrentSection("/nights/abc", "/nights")).toBe(true);
  });

  it("doesn't match other sections", () => {
    expect(isCurrentSection("/live", "/nights")).toBe(false);
    expect(isCurrentSection("/nightsx", "/nights")).toBe(false);
  });
});

describe("NAV_ITEMS", () => {
  it("lists Nights, Questions, Venues and Team, each label matching its URL", () => {
    expect(NAV_ITEMS.map(({ label, href }) => [label, href])).toEqual([
      ["Nights", "/nights"],
      ["Questions", "/questions"],
      ["Venues", "/venues"],
      ["Team", "/users"],
    ]);
  });
});

