import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("react", async (original) => ({ ...(await original<typeof import("react")>()), cache: <T,>(fn: T) => fn }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const results: { data: unknown; error: { code?: string; message: string } | null }[] = [];
const findMemberships = vi.fn(async () => results.shift() ?? { data: [], error: null });
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: { claims: { sub: "u1", email: "host@example.test" } } }) },
    from: () => ({ select: () => ({ eq: () => ({ order: findMemberships }) }) }),
  }),
}));

const { getHost } = await import("./host");
const member = { data: [{ org_id: "o1", role: "owner" }], error: null };
const dropped = { data: null, error: { code: "", message: "TypeError: fetch failed" } };

beforeEach(() => {
  results.length = 0;
  findMemberships.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getHost", () => {
  it("rides out a dropped connection instead of treating the host as signed out", async () => {
    results.push(dropped, dropped, member);
    expect(await getHost()).toMatchObject({ userId: "u1", orgId: "o1", role: "owner" });
    expect(findMemberships).toHaveBeenCalledTimes(3);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("gives up after the retries and logs why", async () => {
    results.push(dropped, dropped, dropped);
    expect(await getHost()).toBeNull();
    expect(findMemberships).toHaveBeenCalledTimes(3);
    expect(console.error).toHaveBeenCalledWith("Couldn't load the user's organization", "", "TypeError: fetch failed");
    // Expected here: clear it so the global "no console.error" guard doesn't fail the test.
    vi.mocked(console.error).mockClear();
  });
});
