import { describe, expect, it } from "vitest";
import { hasLibraryFilters, libraryHref, parseLibraryParams } from "./libraryParams";

describe("parseLibraryParams", () => {
  it("reads filters and the page from the address", () => {
    expect(parseLibraryParams({ q: "sauti", topic: "Music", type: "button", difficulty: "hard", outdated: "1", archived: "1", page: "3" })).toEqual({
      filters: { keyword: "sauti", topic: "Music", type: "button", difficulty: "hard", outOfDate: true, archived: true },
      page: 3,
    });
  });

  it("takes the first of repeated values and ignores empty ones", () => {
    expect(parseLibraryParams({ q: ["a", "b"], topic: "" })).toEqual({ filters: { keyword: "a" }, page: 1 });
  });

  it("ignores values that aren't valid instead of failing", () => {
    expect(parseLibraryParams({ type: "nonsense", difficulty: "impossible", page: "-4" })).toEqual({ filters: {}, page: 1 });
    expect(parseLibraryParams({ page: "abc" }).page).toBe(1);
  });
});

describe("archived filter", () => {
  it("round-trips through the address and counts as a filter", () => {
    expect(libraryHref({ archived: true })).toBe("/questions?archived=1");
    expect(parseLibraryParams({ archived: "1" }).filters).toEqual({ archived: true });
    expect(parseLibraryParams({ archived: "0" }).filters).toEqual({});
    expect(hasLibraryFilters({ archived: true })).toBe(true);
  });
});

describe("libraryHref", () => {
  it("leaves defaults out", () => {
    expect(libraryHref({})).toBe("/questions");
    expect(libraryHref({}, 1)).toBe("/questions");
  });

  it("writes filters and the page, encoding what was typed", () => {
    expect(libraryHref({ keyword: "a&b", outOfDate: true }, 2)).toBe("/questions?q=a%26b&outdated=1&page=2");
  });

  it("round-trips through parseLibraryParams", () => {
    const filters = { keyword: "x y", topic: "History", type: "typeanswer" as const, difficulty: "easy" as const, outOfDate: true };
    const query = Object.fromEntries(new URL(libraryHref(filters, 4), "http://x").searchParams);
    expect(parseLibraryParams(query)).toEqual({ filters, page: 4 });
  });
});

describe("hasLibraryFilters", () => {
  it("is true only when something narrows the list", () => {
    expect(hasLibraryFilters({})).toBe(false);
    expect(hasLibraryFilters({ outOfDate: true })).toBe(true);
    expect(hasLibraryFilters({ keyword: "a" })).toBe(true);
  });
});

describe("sort", () => {
  it("round-trips through the address without counting as a filter", () => {
    const href = libraryHref({ sort: "hardest" });
    expect(href).toBe("/questions?sort=hardest");
    expect(parseLibraryParams({ sort: "hardest" }).filters).toEqual({ sort: "hardest" });
    expect(hasLibraryFilters({ sort: "az" })).toBe(false);
  });

  it("ignores an unknown order", () => {
    expect(parseLibraryParams({ sort: "random" }).filters).toEqual({});
  });
});
