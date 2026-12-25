import { describe, expect, it } from "vitest";
import { nightsHref, NO_NIGHT_FILTERS, NO_VENUE, parseNightsParams } from "./nightsParams";

describe("parseNightsParams", () => {
  it("reads search, venue, dates and page", () => {
    const parsed = parseNightsParams({ q: "arc", venue: "The Arc", from: "2026-01-01", to: "2026-02-01", page: "3" });
    expect(parsed).toEqual({ filters: { query: "arc", venue: "The Arc", dates: { from: "2026-01-01", to: "2026-02-01" } }, page: 3, isPastTab: true });
  });

  it("ignores bad dates and page numbers", () => {
    const parsed = parseNightsParams({ from: "yesterday", to: "2026-13-45", page: "-2" });
    expect(parsed.filters.dates).toEqual({ from: undefined, to: undefined });
    expect(parsed.page).toBe(1);
    expect(parsed.isPastTab).toBe(false);
  });

  it("opens Past when asked or past page 1", () => {
    expect(parseNightsParams({ tab: "past" }).isPastTab).toBe(true);
    expect(parseNightsParams({ page: "2" }).isPastTab).toBe(true);
  });
});

describe("nightsHref", () => {
  it("leaves defaults out", () => {
    expect(nightsHref(NO_NIGHT_FILTERS)).toBe("/nights");
  });

  it("round-trips filters and the page", () => {
    const filters = { query: " arc ", venue: NO_VENUE, dates: { from: "2026-01-01" } };
    const href = nightsHref(filters, 2);
    expect(href).toBe("/nights?q=arc&venue=__none&from=2026-01-01&page=2");
    expect(parseNightsParams(Object.fromEntries(new URL(href, "http://x").searchParams))).toMatchObject({ filters: { query: "arc", venue: NO_VENUE }, page: 2 });
  });
});
