import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/features/live/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(), orgIdOfNight: vi.fn() }));

const { deleteNights } = await import("./actions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("deleteNights", () => {
  it("asks a signed-out host to log in", async () => {
    expect(await deleteNights([NIGHT])).toEqual({ error: expect.stringContaining("signed out") });
  });

  it("rejects ids that aren't nights", async () => {
    expect(await deleteNights(["nope"])).toEqual({ error: expect.stringContaining("couldn’t be found") });
    expect(await deleteNights([])).toEqual({ error: expect.stringContaining("couldn’t be found") });
  });

  it("deletes the nights in the host's organization (questions go with them), never the live one", async () => {
    const fake = fakeSupabase(() => undefined);
    vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
    expect(await deleteNights([NIGHT])).toEqual({});
    const query = fake.queries.find((candidate) => candidate.table === "nights")!;
    expect(query.action).toBe("delete");
    expect(query.filters).toEqual(expect.arrayContaining([["in", "id", [NIGHT]], ["eq", "org_id", ORG], ["neq", "status", "live"]]));
  });

  it("says when the delete failed", async () => {
    const fake = fakeSupabase(() => ({ error: { message: "boom" } }));
    vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
    expect(await deleteNights([NIGHT])).toEqual({ error: "The nights couldn’t be deleted. Try again." });
  });
});
