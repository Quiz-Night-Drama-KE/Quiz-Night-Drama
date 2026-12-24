import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("@/lib/actions/revalidate", () => ({ refresh: vi.fn() }));

const { saveRoundCheckin, setCheckinTone } = await import("./checkinActions");

const NIGHT = "00000000-0000-4000-8000-000000000002";
const ROUND = "00000000-0000-4000-8000-000000000003";
const checkin = { question: "Coffee count?", answers: ["0", "1", "2", "Lost count"] as [string, string, string, string] };

function signIn() {
  const fake = fakeSupabase(() => ({ data: null }));
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: "o", userId: "u" } as never);
  return fake;
}

beforeEach(() => vi.clearAllMocks());

describe("check-in actions", () => {
  it("saves the night's tone while it's a draft", async () => {
    const { queries } = signIn();
    expect(await setCheckinTone(NIGHT, "workplace")).toEqual({});
    const update = queries.find((query) => query.table === "nights" && query.action === "update");
    expect(update?.payload).toEqual({ checkin_tone: "workplace" });
    expect(update && hasEq(update, "status", "draft")).toBe(true);
  });

  it("refuses an unknown tone", async () => {
    signIn();
    expect(await setCheckinTone(NIGHT, "spicy")).toEqual({ error: "That choice isn’t valid." });
  });

  it("saves a round's own check-in, trimmed, and clears it to go back to the built-in one", async () => {
    const { queries } = signIn();
    expect(await saveRoundCheckin(NIGHT, ROUND, { ...checkin, question: "  Coffee count?  " })).toEqual({});
    expect(await saveRoundCheckin(NIGHT, ROUND, null)).toEqual({});
    const updates = queries.filter((query) => query.table === "rounds" && query.action === "update");
    expect(updates.map((query) => query.payload)).toEqual([{ checkin }, { checkin: null }]);
  });

  it("needs all 4 answers", async () => {
    signIn();
    expect(await saveRoundCheckin(NIGHT, ROUND, { ...checkin, answers: ["a", "", "c", "d"] })).toEqual({ error: "Fill in all 4 answers." });
    expect(getHost).not.toHaveBeenCalled();
  });
});
