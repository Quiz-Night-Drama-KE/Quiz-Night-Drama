import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeQuery } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { exportNightResults } = await import("./exportActions");

const ORG = "00000000-0000-4000-8000-000000000001";
const PLAYED = "00000000-0000-4000-8000-000000000010";
const IMPORTED = "00000000-0000-4000-8000-000000000011";
const button = (text: string) => ({ type: "button", text, body: null, options: ["A", "B", "C", "D"], answer: { value: "A" } });

function signIn(respond: (query: FakeQuery) => { data?: unknown } | undefined) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "user-1" } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("exportNightResults", () => {
  it("rejects bad ids, an empty choice and more than 50 nights before touching the database", async () => {
    const { queries } = signIn(() => undefined);
    expect(await exportNightResults([])).toEqual({ error: expect.stringContaining("50") });
    expect(await exportNightResults(["not-a-uuid"])).toEqual({ error: expect.any(String) });
    expect(await exportNightResults(Array.from({ length: 51 }, () => PLAYED))).toEqual({ error: expect.any(String) });
    expect(queries).toHaveLength(0);
  });

  it("asks a signed-out host to log in", async () => {
    expect(await exportNightResults([PLAYED])).toEqual({ error: expect.stringContaining("signed out") });
  });

  it("only reads the host's own organization's past nights", async () => {
    const { queries } = signIn(() => undefined);
    expect(await exportNightResults([PLAYED])).toEqual({ error: expect.any(String) });
    const nights = queries.find((query) => query.table === "nights")!;
    expect(nights.filters).toEqual(expect.arrayContaining([["eq", "org_id", ORG], ["eq", "status", "played"], ["in", "id", [PLAYED]]]));
  });

  it("builds a sheet per night: a played night with its teams, an imported one with its questions only", async () => {
    const { queries } = signIn((query) => {
      if (query.table === "nights")
        return { data: [{ id: PLAYED, title: "Last Friday", night_date: "2026-11-20" }, { id: IMPORTED, title: "Old quiz", night_date: "2025-06-06" }] };
      if (query.table === "games") return { data: [{ id: "g1", night_id: PLAYED, created_at: "2026-11-20" }] };
      if (query.table === "game_questions") return { data: [{ game_id: "g1", question_id: "q1", round_number: 0, round_topic: "Kenya", position: 0, points_multiplier: 2 }] };
      if (query.table === "teams") return { data: [{ id: "t1", game_id: "g1", name: "Quizzly Bears" }] };
      if (query.table === "answers")
        return { data: [{ game_id: "g1", team_id: "t1", question_id: "q1", payload: { value: "A" }, auto_correct: true, auto_points: 2, override: null, override_points: null, answer_ms: 2000 }] };
      if (query.table === "disputes") return { data: [{ game_id: "g1", team_id: "t1", question_id: "q1", status: "awarded" }] };
      if (query.table === "rounds") return { data: [{ id: "r1", position: 0, topic: "Old times" }] };
      if (query.table === "questions" && query.filters.some(([op, column]) => op === "in" && column === "night_id"))
        return { data: [{ id: "q9", night_id: IMPORTED, round_id: "r1", position: 0, ...button("Imported question") }] };
      if (query.table === "questions") return { data: [{ id: "q1", ...button("Played question") }] };
      return undefined;
    });
    const result = await exportNightResults([PLAYED, IMPORTED]);
    expect(result.error).toBeUndefined();
    const [played, imported] = result.sheets!;
    expect(played.rows[3].slice(0, 3)).toEqual(["Place", "Team", "Round 1: Kenya"]);
    expect(played.rows[1]).toContain("Played question");
    // The final bonus counts double: right on a question worth 2.
    expect(played.rows[4].slice(0, 5)).toEqual([1, "Quizzly Bears", 2, 2, 1]);
    expect(played.rows[4].at(-1)).toBe(2);
    expect(played.questionRows[1].slice(0, 3)).toEqual(["Round 1: Kenya", 1, "Played question"]);
    expect(played.questionRows[1][5]).toBe(2);
    expect(imported.questionRows[1].slice(0, 3)).toEqual(["Round 1: Old times", 1, "Imported question"]);
    expect(imported.rows).toHaveLength(4);
    expect(imported.rows[1]).toContain("Imported question");
    // Every table is read within the organization.
    for (const query of queries.filter((entry) => entry.table !== "nights")) {
      expect(query.filters).toContainEqual(["eq", "org_id", ORG]);
    }
  });

  it("fails the export rather than saving a sheet with rows missing", async () => {
    signIn((query) => {
      if (query.table === "nights") return { data: [{ id: PLAYED, title: "Last Friday", night_date: "2026-11-20" }] };
      if (query.table === "games") return { data: [{ id: "g1", night_id: PLAYED, created_at: "2026-11-20" }] };
      if (query.table === "teams") return { data: null, error: { message: "timeout" } };
      return undefined;
    });
    expect(await exportNightResults([PLAYED])).toEqual({ error: expect.stringContaining("couldn’t be loaded") });
  });
});
