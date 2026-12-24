import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq, type FakeQuery } from "@/lib/testing/fakeSupabase";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { saveVenue, deleteVenue, deleteVenues } = await import("./actions");
const { ensureVenue } = await import("@/lib/venues/ensureVenue");

const ORG = "00000000-0000-4000-8000-000000000001";
const VENUE = "00000000-0000-4000-8000-000000000002";
const input = { name: "  The Pub " };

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

/** The venue exists in the organization and no night is live. */
const existingVenueNothingLive: Respond = (query) => {
  if (query.table === "nights") return { data: [] };
  return query.action === "select" ? { data: { id: VENUE } } : undefined;
};

describe("saveVenue", () => {
  it("validates before checking the session", async () => {
    const result = await saveVenue(null, { name: "  " });
    expect(result.errors?.name).toBe("Enter the venue’s name.");
    expect(getHost).not.toHaveBeenCalled();
  });

  it("limits the name", async () => {
    const result = await saveVenue(null, { name: "x".repeat(81) });
    expect(result.errors?.name).toMatch(/80 characters/);
  });

  it("asks a signed-out host to log in", async () => {
    expect(await saveVenue(null, input)).toEqual({ error: SIGNED_OUT });
  });

  it("adds a venue to the host's organization, trimmed", async () => {
    const { queries } = signIn();
    expect(await saveVenue(null, input)).toEqual({});
    expect(writes(queries, "insert")[0].payload).toEqual({ org_id: ORG, name: "The Pub" });
    expect(revalidatePath).toHaveBeenCalledWith("/venues");
  });

  it("explains a duplicate name", async () => {
    signIn((query) => (query.action === "insert" ? { error: { code: "23505", message: "duplicate" } } : undefined));
    const result = await saveVenue(null, input);
    expect(result.errors?.name).toBe("You already have a venue called “The Pub”.");
  });

  it("renames through the database function, which renames the nights too", async () => {
    const { rpc } = signIn(existingVenueNothingLive);
    expect(await saveVenue(VENUE, input)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("update_venue", { venue_id: VENUE, venue_name: "The Pub" });
  });

  it("won't save a venue outside the organization", async () => {
    const { rpc, queries } = signIn();
    expect(await saveVenue(VENUE, input)).toEqual({ error: "That venue couldn’t be found." });
    expect(hasEq(queries[0], "org_id", ORG)).toBe(true);
    expect(rpc).not.toHaveBeenCalled();
    expect(await saveVenue("nope", input)).toEqual({ error: "That venue couldn’t be found." });
  });

  it("explains a rename onto a name another venue has, and onto colliding nights", async () => {
    signIn(existingVenueNothingLive, { error: { code: "23505", message: 'duplicate key value violates unique constraint "venues_org_name_key"' } });
    expect((await saveVenue(VENUE, input)).errors?.name).toMatch(/already have a venue called “The Pub”/);

    signIn(existingVenueNothingLive, { error: { code: "23505", message: 'duplicate key value violates unique constraint "nights_org_venue_date_key"' } });
    expect((await saveVenue(VENUE, input)).errors?.name).toMatch(/same date/);
  });
});

describe("deleting once a night is live or played", () => {
  const OTHER = "00000000-0000-4000-8000-0000000000aa";
  const respond: Respond = (query) => {
    if (query.table === "venues" && query.action === "select") return { data: [{ id: VENUE, name: "The Junction" }, { id: OTHER, name: "Rooftop" }] };
    if (query.table === "nights") return { data: [{ venue_key: "the junction" }] };
    return undefined;
  };

  it("refuses a venue with a live or played night, deleting nothing", async () => {
    const { queries } = signIn((query) => (query.table === "venues" && query.action === "select" ? { data: [{ id: VENUE, name: "The Junction" }] } : respond(query)));
    expect(await deleteVenue(VENUE)).toEqual({ error: "Quiz nights have been played here, so this venue stays with their results." });
    expect(writes(queries, "delete")).toHaveLength(0);
    const lookup = queries.find((query) => query.table === "nights")!;
    expect(lookup.filters).toContainEqual(["in", "status", ["live", "played"]]);
  });

  it("refuses to rename a venue with a live night", async () => {
    const { rpc } = signIn((query) => {
      if (query.table === "venues" && query.action === "select") return { data: query.filters.some(([op]) => op === "in") ? [{ id: VENUE, name: "The Junction" }] : { id: VENUE } };
      if (query.table === "nights") return { data: [{ venue_key: "the junction" }] };
      return undefined;
    });
    expect(await saveVenue(VENUE, { name: "New name" })).toEqual({ error: "A quiz night here is live right now. Edit the venue once the night ends." });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("deletes the rest of a selection and says how many were skipped", async () => {
    const { queries } = signIn(respond);
    expect(await deleteVenues([VENUE, OTHER])).toEqual({ skipped: 1 });
    expect(writes(queries, "delete")[0].filters).toContainEqual(["in", "id", [OTHER]]);
  });
});

describe("deleteVenues", () => {
  const OTHER = "00000000-0000-4000-8000-0000000000aa";

  it("rejects an empty list or a bad id before checking the session", async () => {
    expect(await deleteVenues([])).toEqual({ error: "That venue couldn’t be found." });
    expect(await deleteVenues(["nope"])).toEqual({ error: "That venue couldn’t be found." });
  });

  it("deletes every venue in one query within the organization, including ones nights used", async () => {
    const { queries } = signIn((query) => {
      if (query.table === "venues" && query.action === "select") return { data: [{ id: VENUE, name: "The Pub" }, { id: OTHER, name: "Busy Bar" }] };
      if (query.table === "nights") return { data: [] };
      return undefined;
    });
    expect(await deleteVenues([VENUE, OTHER, VENUE])).toEqual({});
    const del = writes(queries, "delete")[0];
    expect(del.filters).toContainEqual(["in", "id", [VENUE, OTHER]]);
    expect(hasEq(del, "org_id", ORG)).toBe(true);
  });

  it("reports a failed delete", async () => {
    signIn((query) => {
      if (query.table === "venues" && query.action === "select") return { data: [{ id: VENUE, name: "The Pub" }] };
      if (query.table === "nights") return { data: [] };
      return query.action === "delete" ? { error: { message: "x" } } : undefined;
    });
    expect(await deleteVenues([VENUE])).toEqual({ error: "The venues couldn’t be deleted. Try again." });
  });
});

describe("deleteVenue", () => {
  it("deletes a venue even when past nights were held there, leaving the nights alone", async () => {
    const { queries } = signIn((query) => {
      if (query.table === "venues" && query.action === "select") return { data: [{ id: VENUE, name: "The Pub" }] };
      if (query.table === "nights") return { data: [] };
      return undefined;
    });
    expect(await deleteVenue(VENUE)).toEqual({});
    expect(writes(queries, "delete")).toHaveLength(1);
    expect(queries.filter((query) => query.table === "nights" && query.action !== "select")).toHaveLength(0);
  });

  it("requires a signed-in host and a venue of theirs", async () => {
    expect(await deleteVenue(VENUE)).toEqual({ error: SIGNED_OUT });
    signIn();
    expect(await deleteVenue("nope")).toEqual({ error: "That venue couldn’t be found." });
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
