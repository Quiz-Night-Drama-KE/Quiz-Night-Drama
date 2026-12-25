import { describe, expect, it, vi } from "vitest";
import { PAGE_SIZE, selectAllPages } from "./selectAllPages";

/** A table of `total` rows that, like Supabase, returns at most PAGE_SIZE a request. */
const table = (total: number) =>
  vi.fn(async (from: number, to: number) => ({
    data: Array.from({ length: Math.max(0, Math.min(to + 1, total, from + PAGE_SIZE) - from) }, (_, index) => from + index),
    error: null,
  }));

describe("selectAllPages", () => {
  it.each([0, 1, PAGE_SIZE, PAGE_SIZE + 1, 2500])("reads all %i rows", async (total) => {
    const rows = await selectAllPages(table(total));
    expect(rows).toHaveLength(total);
    expect(new Set(rows).size).toBe(total);
  });

  it("stops at the given maximum without asking past it", async () => {
    const page = table(5000);
    expect(await selectAllPages(page, 1500)).toHaveLength(1500);
    expect(page.mock.calls).toEqual([[0, 999], [1000, 1499]]);
  });

  it("returns null when any page fails, never a partial list", async () => {
    const page = vi.fn(async (from: number) => (from ? { data: null, error: { message: "down" } } : { data: Array(PAGE_SIZE).fill(0), error: null }));
    expect(await selectAllPages(page)).toBeNull();
  });
});
