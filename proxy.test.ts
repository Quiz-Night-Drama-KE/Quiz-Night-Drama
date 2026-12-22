import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/proxy", () => ({ updateSession: vi.fn() }));

const { config } = await import("./proxy");

/** Whether the proxy runs for a path, the way Next matches the config's pattern. */
const runsFor = (path: string) => config.matcher.some((pattern) => new RegExp(`^${pattern}$`).test(path));

describe("proxy matcher", () => {
  it("leaves static files alone, including Google's site verification file", () => {
    expect(runsFor("/google576b60382e1ca3a9.html")).toBe(false);
    expect(runsFor("/icons/icon-512.png")).toBe(false);
  });

  it("still runs for pages", () => {
    expect(runsFor("/nights")).toBe(true);
    expect(runsFor("/login")).toBe(true);
  });
});
