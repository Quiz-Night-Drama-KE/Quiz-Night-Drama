import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq, type FakeQuery } from "@/features/live/fakeSupabase";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { saveVenue, archiveVenue, restoreVenue, deleteVenue } = await import("./actions");
const { ensureVenue } = await import("@/lib/venues/ensureVenue");

const ORG = "00000000-0000-4000-8000-000000000001";
const VENUE = "00000000-0000-4000-8000-000000000002";
const input = { name: "  The Pub ", area: " Westlands ", notes: "", maxTeams: "12", playersPerTeam: "" };

type Respond = Parameters<typeof fakeSupabase>[0];
type RpcResult = { error: { code: string; message: string } | null };

function signIn(respond?: Respond, rpcResult: RpcResult = { error: null }) {
  const fake = fakeSupabase(respond);
  const rpc = vi.fn<(name: string, args: Record<string, unknown>) => Promise<unknown>>(async () => ({ data: null, ...rpcResult }));
  const supabase = { ...(fake.supabase as object), rpc } as never;
  vi.mocked(getHost).mockResolvedValue({ supabase, orgId: ORG, userId: "user-1", role: "owner", email: "host@example.com" } as never);
  return { ...fake, rpc };
}
const writes = (queries: FakeQuery[], action: FakeQuery["action"]) => queries.filter((query) => query.table === "venues" && query.action === action);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("saveVenue", () => {
  it("validates before checking the session", async () => {
    const result = await saveVenue(null, { ...input, name: "  ", maxTeams: "500", playersPerTeam: "0" });
    expect(result.errors?.name).toBe("Enter the venue’s name.");
    expect(result.errors?.maxTeams).toMatch(/1 to 100/);
    expect(result.errors?.playersPerTeam).toMatch(/1 to 20/);
    expect(getHost).not.toHaveBeenCalled();
  });

  it("limits the name and notes", async () => {
    const result = await saveVenue(null, { ...input, name: "x".repeat(81), notes: "n".repeat(501) });
    expect(result.errors?.name).toMatch(/80 characters/);
    expect(result.errors?.notes).toMatch(/500 characters/);
  });

  it("asks a signed-out host to log in", async () => {
    expect(await saveVenue(null, input)).toEqual({ error: SIGNED_OUT });
  });

  it("adds a venue to the host's organization, trimmed", async () => {
    const { queries } = signIn();
    expect(await saveVenue(null, input)).toEqual({});
    expect(writes(queries, "insert")[0].payload).toEqual({
      org_id: ORG,
      name: "The Pub",
      area: "Westlands",
      notes: null,
      default_max_teams: 12,
      default_players_per_team: null,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/venues");
  });

  it("explains a duplicate name", async () => {
    signIn((query) => (query.action === "insert" ? { error: { code: "23505", message: "duplicate" } } : undefined));
    const result = await saveVenue(null, input);
    expect(result.errors?.name).toBe("You already have a venue called “The Pub”. If it’s archived, restore it from the Archived section.");
  });

  it("renames through the database function, which renames the nights too", async () => {
    const { rpc } = signIn((query) => (query.action === "select" ? { data: { id: VENUE } } : undefined));
    expect(await saveVenue(VENUE, input)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("update_venue", {
      venue_id: VENUE,
      venue_name: "The Pub",
      venue_area: "Westlands",
      venue_notes: null,
      venue_max_teams: 12,
      venue_players_per_team: null,
    });
  });

  it("won't save a venue outside the organization", async () => {
    const { rpc, queries } = signIn();
    expect(await saveVenue(VENUE, input)).toEqual({ error: "That venue couldn’t be found." });
    expect(hasEq(queries[0], "org_id", ORG)).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
    expect(await saveVenue("nope", input)).toEqual({ error: "That venue couldn’t be found." });
  });

  it("explains a rename onto a name another venue has, and onto colliding nights", async () => {
    signIn((query) => (query.action === "select" ? { data: { id: VENUE } } : undefined), { error: { code: "23505", message: 'duplicate key value violates unique constraint "venues_org_name_key"' } });
    expect((await saveVenue(VENUE, input)).errors?.name).toMatch(/already have a venue called “The Pub”/);

    signIn((query) => (query.action === "select" ? { data: { id: VENUE } } : undefined), { error: { code: "23505", message: 'duplicate key value violates unique constraint "nights_org_venue_date_key"' } });
    expect((await saveVenue(VENUE, input)).errors?.name).toMatch(/same date/);
  });
});

describe("archiveVenue and restoreVenue", () => {
  it("require a valid id and a signed-in host", async () => {
    expect(await archiveVenue("nope")).toEqual({ error: "That venue couldn’t be found." });
    expect(await archiveVenue(VENUE)).toEqual({ error: SIGNED_OUT });
    expect(await restoreVenue(VENUE)).toEqual({ error: SIGNED_OUT });
  });

  it("archives by setting a timestamp, within the organization", async () => {
    const { queries } = signIn((query) => (query.action === "update" ? { data: [{ id: VENUE }] } : undefined));
    expect(await archiveVenue(VENUE)).toEqual({});
    const update = writes(queries, "update")[0];
    expect((update.payload as { archived_at: string }).archived_at).toMatch(/^\d{4}-/);
    expect(hasEq(update, "id", VENUE) && hasEq(update, "org_id", ORG)).toBe(true);
  });

  it("restores by clearing the timestamp", async () => {
    const { queries } = signIn((query) => (query.action === "update" ? { data: [{ id: VENUE }] } : undefined));
    expect(await restoreVenue(VENUE)).toEqual({});
    expect(writes(queries, "update")[0].payload).toEqual({ archived_at: null });
  });

  it("reports a venue that isn't theirs", async () => {
    signIn();
    expect(await archiveVenue(VENUE)).toEqual({ error: "That venue couldn’t be found." });
  });
});

describe("deleteVenue", () => {
  const venueRow = (query: FakeQuery) => (query.table === "venues" && query.action === "select" ? { data: { id: VENUE, name: "The Pub" } } : undefined);

  it("deletes a venue no night has used", async () => {
    const { queries } = signIn((query) => venueRow(query) ?? (query.table === "nights" ? { count: 0 } : undefined));
    expect(await deleteVenue(VENUE)).toEqual({});
    expect(writes(queries, "delete")).toHaveLength(1);
    const nights = queries.find((query) => query.table === "nights")!;
    expect(nights.filters).toContainEqual(["eq", "venue_key", "the pub"]);
  });

  it("refuses when nights were held there, and says to archive", async () => {
    const { queries } = signIn((query) => venueRow(query) ?? (query.table === "nights" ? { count: 3 } : undefined));
    expect((await deleteVenue(VENUE)).error).toMatch(/Archive it instead/);
    expect(writes(queries, "delete")).toHaveLength(0);
  });

  it("requires a signed-in host and a venue of theirs", async () => {
    expect(await deleteVenue(VENUE)).toEqual({ error: SIGNED_OUT });
    signIn();
    expect(await deleteVenue(VENUE)).toEqual({ error: "That venue couldn’t be found." });
  });
});

describe("ensureVenue", () => {
  it("saves a typed venue for the organization", async () => {
    const { queries } = signIn();
    const host = await getHost();
    await ensureVenue(host!, "  Rooftop Bar ");
    expect(writes(queries, "insert")[0].payload).toEqual({ org_id: ORG, name: "Rooftop Bar" });
  });

  it("leaves an existing venue alone and ignores blank or oversized names", async () => {
    const { queries } = signIn(() => ({ error: { code: "23505", message: "duplicate" } }));
    const host = await getHost();
    await expect(ensureVenue(host!, "Rooftop Bar")).resolves.toBeUndefined();
    await ensureVenue(host!, "   ");
    await ensureVenue(host!, "x".repeat(81));
    expect(queries).toHaveLength(1);
  });
});
