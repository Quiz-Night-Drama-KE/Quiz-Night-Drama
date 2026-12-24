import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/nights/venueHistory", () => ({ questionsUsedAtVenue: vi.fn(async () => []) }));

const { searchBankQuestions } = await import("./bankData");

const NIGHT = "00000000-0000-4000-8000-000000000002";

const row = (id: string, text: string, overrides: Record<string, unknown>) => ({
  id,
  night_id: "other-night",
  type: "typeanswer",
  text,
  body: null,
  options: null,
  answer: { value: "A", alts: [] },
  topic: null,
  times_played: 0,
  times_correct: 0,
  copied_from: null,
  is_time_sensitive: false,
  freshness_reason: null,
  nights: { title: "Quiz", night_date: "2026-01-01", venue: null, status: "draft", imported: false },
  ...overrides,
});

function host(rows: unknown[]) {
  const fake = fakeSupabase((query) => (query.table === "questions" && query.filters.some(([method]) => method === "neq") ? { data: rows } : { data: [] }));
  return { host: { supabase: fake.supabase, orgId: "org", userId: "u" } as never, queries: fake.queries };
}

beforeEach(() => vi.clearAllMocks());

describe("searchBankQuestions", () => {
  it("offers approved originals from nights being planned and ones kept outside any night", async () => {
    const { host: signedIn, queries } = host([
      row("draft", "Capital of Kenya?", {}),
      row("kept", "Longest river in Africa?", { night_id: null, nights: null }),
      row("copy", "Tallest mountain in Africa?", { copied_from: "draft" }),
      row("played-copy", "Largest lake in Africa?", { copied_from: "draft", nights: { title: "Old", night_date: "2025-01-01", venue: null, status: "played", imported: false } }),
    ]);
    const { items } = await searchBankQuestions(signedIn, NIGHT, {});
    expect(items.map((item) => item.id)).toEqual(["draft", "kept", "played-copy"]);
    expect(items[1]).toMatchObject({ nightId: null, fromTitle: "" });
    // A question with no night must not be dropped by "not this night".
    const search = queries.find((query) => query.filters.some(([method]) => method === "neq"));
    expect(search?.filters).toContainEqual(["or", `night_id.is.null,night_id.neq.${NIGHT}`]);
  });
});
