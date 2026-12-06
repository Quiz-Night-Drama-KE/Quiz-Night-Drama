import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => undefined }));

type Counts = { venues: number; imports: number; played?: number; nights: number; members: number; invitations: number };
let counts: Counts;
let dismissedAt: string | null;
const rpc = vi.fn();

/** A query builder that resolves to a count chosen by the table and the filters applied. */
function countQuery(table: string) {
  const filters: string[] = [];
  const builder: Record<string, unknown> = {
    eq: (column: string) => (filters.push(column), builder),
    is: () => builder,
    gt: () => builder,
    then: (resolve: (value: unknown) => void) => {
      const count = table === "venues" ? counts.venues : table === "organization_members" ? counts.members : table === "invitations" ? counts.invitations : filters.includes("imported") ? counts.imports : filters.includes("status") ? (counts.played ?? 0) : counts.nights;
      resolve({ count, error: null });
    },
  };
  return builder;
}

vi.mock("@/lib/auth/host", () => ({
  getHost: async () => ({
    orgId: "org-1",
    supabase: {
      rpc: (...args: unknown[]) => rpc(...args),
      from: (table: string) =>
        table === "organizations"
          ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { setup_checklist_dismissed_at: dismissedAt }, error: null }) }) }) }
          : { select: () => countQuery(table) },
    },
  }),
}));

const { getSetupProgress, rememberSetupComplete } = await import("./queries");

describe("getSetupProgress", () => {
  beforeEach(() => {
    counts = { venues: 0, imports: 0, nights: 0, members: 1, invitations: 0 };
    dismissedAt = null;
    rpc.mockReset().mockResolvedValue({ error: null });
  });

  it("starts with nothing done", async () => {
    expect(await getSetupProgress()).toEqual({ state: { hasVenue: false, hasImport: false, hasTeam: false, hasNight: false }, isDismissed: false });
  });

  it("marks each step done from its own data", async () => {
    counts = { venues: 1, imports: 0, nights: 1, members: 1, invitations: 0 };
    expect((await getSetupProgress())?.state).toEqual({ hasVenue: true, hasImport: false, hasTeam: false, hasNight: true });
    counts = { venues: 0, imports: 2, nights: 2, members: 1, invitations: 0 };
    expect((await getSetupProgress())?.state).toMatchObject({ hasImport: true, hasNight: true });
  });

  it("counts a night played in the app as having past questions, so importing isn't needed", async () => {
    counts = { ...counts, played: 1 };
    expect((await getSetupProgress())?.state.hasImport).toBe(true);
  });

  it("hides the checklist for good once asked to remember it's complete", async () => {
    await rememberSetupComplete();
    expect(rpc).toHaveBeenCalledWith("dismiss_setup_checklist", { target_org_id: "org-1" });
  });

  it("counts a second member or a pending invitation as the team", async () => {
    counts.members = 2;
    expect((await getSetupProgress())?.state.hasTeam).toBe(true);
    counts = { ...counts, members: 1, invitations: 1 };
    expect((await getSetupProgress())?.state.hasTeam).toBe(true);
  });

  it("reports a hidden checklist", async () => {
    dismissedAt = "2026-11-24T09:00:00Z";
    expect((await getSetupProgress())?.isDismissed).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("never writes to the database while loading, even when every step is done", async () => {
    counts = { venues: 1, imports: 1, nights: 2, members: 2, invitations: 0 };
    const progress = await getSetupProgress();
    expect(progress?.isDismissed).toBe(false);
    expect(progress && Object.values(progress.state).every(Boolean)).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
  });
});
