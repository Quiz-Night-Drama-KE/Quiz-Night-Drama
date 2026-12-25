import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { listVenueRows } = await import("./queries");

const ORG = "00000000-0000-4000-8000-000000000001";

function signIn(options: { venues?: unknown[]; stats?: unknown[]; statsError?: boolean }) {
  const fake = fakeSupabase((query) => (query.table === "venues" ? { data: options.venues ?? [] } : undefined));
  fake.rpc.mockResolvedValue({ data: options.stats ?? [], error: options.statsError ? { message: "boom" } : null });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG } as never);
  return fake;
}

beforeEach(() => vi.clearAllMocks());

describe("listVenueRows", () => {
  it("takes each venue's counts from the database, matched by name ignoring case and spaces", async () => {
    const fake = signIn({
      venues: [
        { id: "v1", name: " The Arc " },
        { id: "v2", name: "Kilimani" },
      ],
      stats: [{ venue_key: "the arc", night_count: 1500, played_count: 1200, planned_count: 299, last_played_on: "2026-12-04", is_live: true }],
    });
    const rows = await listVenueRows();
    expect(fake.rpc).toHaveBeenCalledWith("venue_night_stats", { stats_org_id: ORG });
    expect(rows).toEqual([
      { id: "v1", name: " The Arc ", nightCount: 1500, playedCount: 1200, lastPlayedOn: "2026-12-04", plannedCount: 299, isLive: true },
      { id: "v2", name: "Kilimani", nightCount: 0, playedCount: 0, lastPlayedOn: null, plannedCount: 0, isLive: false },
    ]);
  });

  it("returns null when the counts can't be loaded", async () => {
    signIn({ venues: [{ id: "v1", name: "Arc" }], statsError: true });
    expect(await listVenueRows()).toBeNull();
  });

  it("returns nothing when signed out", async () => {
    vi.mocked(getHost).mockResolvedValue(null as never);
    expect(await listVenueRows()).toEqual([]);
  });
});
