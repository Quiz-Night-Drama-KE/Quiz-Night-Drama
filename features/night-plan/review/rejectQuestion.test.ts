import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";
import { SIGNED_OUT } from "@/lib/actions/common";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/actions/revalidate", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { deleteQuestion, rejectQuestion } = await import("./rejectQuestion");

const NIGHT = "00000000-0000-4000-8000-000000000002";
const QUESTION = "00000000-0000-4000-8000-000000000003";

function signIn(respond?: Parameters<typeof fakeSupabase>[0]) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: "org", userId: "user-1" } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("deleteQuestion", () => {
  it("asks a signed-out host to log in", async () => {
    expect(await deleteQuestion(NIGHT, QUESTION)).toEqual({ error: SIGNED_OUT });
  });

  it("keeps an approved original in the library, only taking it out of the night", async () => {
    const { queries } = signIn((query) => (query.action === "update" ? { data: [{ id: QUESTION }] } : undefined));
    expect(await deleteQuestion(NIGHT, QUESTION)).toEqual({});
    const [detach] = queries;
    expect(detach.action).toBe("update");
    expect(detach.payload).toEqual({ night_id: null, round_id: null, position: 0 });
    expect(hasEq(detach, "status", "approved")).toBe(true);
    expect(detach.filters).toContainEqual(["is", "copied_from", null]);
    expect(detach.filters).toContainEqual(["neq", "type", "info"]);
    expect(queries.some((query) => query.action === "delete")).toBe(false);
  });

  it("deletes a pending question or a copy outright", async () => {
    const { queries } = signIn((query) => (query.action === "update" ? { data: [] } : undefined));
    expect(await deleteQuestion(NIGHT, QUESTION)).toEqual({});
    const removal = queries.find((query) => query.action === "delete");
    expect(removal && hasEq(removal, "id", QUESTION) && hasEq(removal, "night_id", NIGHT)).toBe(true);
  });

  it("says so when the question can't be removed", async () => {
    signIn((query) => (query.action === "update" ? { error: { message: "boom" } } : undefined));
    expect(await deleteQuestion(NIGHT, QUESTION)).toEqual({ error: "The question couldn’t be removed. Try again." });
  });
});

describe("rejectQuestion", () => {
  it("deletes a rejected draft outright, never keeping it in the library", async () => {
    const { queries } = signIn((query) =>
      query.action === "select" ? { data: { org_id: "org", text: "Q?", type: "typeanswer", body: null, options: null, answer: { value: "A", alts: [] }, rounds: { topic: "Music" } } } : undefined,
    );
    expect(await rejectQuestion(NIGHT, QUESTION, [], "")).toEqual({});
    expect(queries.some((query) => query.action === "update")).toBe(false);
    expect(queries.some((query) => query.action === "delete" && hasEq(query, "id", QUESTION))).toBe(true);
  });
});
