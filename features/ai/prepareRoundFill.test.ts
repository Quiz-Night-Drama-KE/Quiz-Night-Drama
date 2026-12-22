import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/nights/venueHistory", () => ({ questionsUsedAtVenue: vi.fn(async () => [{ text: "Heard at the venue", usedOn: "2026-01-01" }]) }));

const { prepareRoundFill } = await import("./actions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const ROUND = "00000000-0000-4000-8000-000000000003";

function signIn(questionsInRound: number) {
  const fake = fakeSupabase((query) => {
    if (query.table === "rounds") return { data: { org_id: ORG, topic: "Art", planned_count: 10 } };
    if (query.table === "questions" && query.filters.some(([, column]) => column === "round_id")) return { data: null, count: questionsInRound };
    if (query.table === "questions") return { data: [{ text: "Already in the night" }, { text: "Heard at the venue" }] };
    return { data: [] };
  });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
}

beforeEach(() => vi.clearAllMocks());

describe("prepareRoundFill", () => {
  it("says how many questions AI will write and how many it steers clear of, counting each once", async () => {
    signIn(4);
    expect(await prepareRoundFill(NIGHT, ROUND)).toEqual({ topic: "Art", needed: 6, avoiding: 2 });
  });

  it("stops when the round is already full", async () => {
    signIn(10);
    expect(await prepareRoundFill(NIGHT, ROUND)).toEqual({ error: "This round already has all its questions." });
  });
});
