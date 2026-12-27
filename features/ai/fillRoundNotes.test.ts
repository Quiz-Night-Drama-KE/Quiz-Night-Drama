import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/nights/venueHistory", () => ({ questionsUsedAtVenue: vi.fn(async () => []) }));
// Stop before calling AI: these tests are about the notes, not the writing.
vi.mock("@/lib/ai/usage", () => ({ withAiAllowance: vi.fn(async () => ({ error: "Stopped before AI." })) }));

const { fillRoundWithAi } = await import("./actions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const ROUND = "00000000-0000-4000-8000-000000000003";

function signIn(savedNotes: string) {
  const fake = fakeSupabase((query) => {
    if (query.table === "rounds" && query.action === "select") return { data: { org_id: ORG, topic: "History", planned_count: 5, ai_notes: savedNotes } };
    if (query.table === "questions" && query.filters.some(([, column]) => column === "round_id")) return { data: null, count: 2 };
    return { data: [] };
  });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}
const notesUpdates = (fake: ReturnType<typeof fakeSupabase>) => fake.queries.filter((query) => query.table === "rounds" && query.action === "update").map((query) => query.payload);

beforeEach(() => vi.clearAllMocks());

describe("fillRoundWithAi notes", () => {
  it("saves what the host just told AI on the round, trimmed", async () => {
    const fake = signIn("");
    await fillRoundWithAi(NIGHT, ROUND, "  Focus on the 1960s ");
    expect(notesUpdates(fake)).toEqual([{ ai_notes: "Focus on the 1960s" }]);
  });

  it("leaves the saved notes alone when they haven't changed, or when none are given (a whole-night fill)", async () => {
    const same = signIn("No politics");
    await fillRoundWithAi(NIGHT, ROUND, "No politics");
    expect(notesUpdates(same)).toEqual([]);
    const none = signIn("No politics");
    await fillRoundWithAi(NIGHT, ROUND);
    expect(notesUpdates(none)).toEqual([]);
  });

  it("turns away notes over 500 characters before saving anything", async () => {
    const fake = signIn("");
    expect(await fillRoundWithAi(NIGHT, ROUND, "x".repeat(501))).toEqual({ error: "Keep notes for AI under 500 characters." });
    expect(fake.queries).toEqual([]);
  });
});
