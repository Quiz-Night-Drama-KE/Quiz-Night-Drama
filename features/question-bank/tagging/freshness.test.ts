import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";
import { fakeSupabase, hasEq, type FakeQuery } from "@/lib/testing/fakeSupabase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
const askForJson = vi.fn();
vi.mock("@/lib/ai/client", () => ({
  askForJson: (...args: unknown[]) => askForJson(...args),
}));
vi.mock("@/lib/ai/usage", () => ({
  withAiAllowance: (
    _host: unknown,
    _org: unknown,
    _feature: unknown,
    run: () => unknown,
  ) => run(),
}));

const { tagUntagged, checkFreshness } = await import("./topicTagging");
const { addFromBank } = await import("../picker/addFromBankAction");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const ROUND = "00000000-0000-4000-8000-000000000003";
const Q1 = "00000000-0000-4000-8000-000000000011";
const Q2 = "00000000-0000-4000-8000-000000000012";

const row = (id: string, text: string, answer: string) => ({
  id,
  type: "typeanswer",
  text,
  body: null,
  options: null,
  answer: { value: answer, alts: [] },
  nights: { night_date: "2019-12-10" },
});
const updates = (queries: FakeQuery[]) =>
  queries.filter(
    (query) => query.table === "questions" && query.action === "update",
  );

function signIn(respond: Parameters<typeof fakeSupabase>[0]) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({
    supabase: fake.supabase,
    orgId: ORG,
    userId: "user-1",
  } as never);
  return {
    host: { supabase: fake.supabase, orgId: ORG, userId: "user-1" } as never,
    queries: fake.queries,
  };
}

const rows = [
  row(Q1, "Who is the current Miss Universe?", "Zozibini Tunzi"),
  row(Q2, "Capital of Kenya?", "Nairobi"),
];
const dated = [
  {
    n: 1,
    reason: "Miss Universe changes every year.",
    rewrite_question: "Who won Miss Universe 2019?",
    rewrite_answer: "Zozibini Tunzi",
  },
];

beforeEach(() => vi.clearAllMocks());

describe("tagUntagged", () => {
  it("tags topics and flags out-of-date questions in one AI request", async () => {
    const { host, queries } = signIn((query) =>
      query.action === "select" &&
      query.filters.some(([m, c]) => m === "is" && c === "topic")
        ? { data: rows }
        : undefined,
    );
    askForJson.mockResolvedValue({
      data: {
        results: [
          { n: 1, topic: "Pageants" },
          { n: 2, topic: "Geography" },
        ],
        dated,
      },
    });
    expect(await tagUntagged(host)).toEqual({ tagged: 2, flagged: 1 });
    expect(askForJson).toHaveBeenCalledTimes(1);
    expect(askForJson.mock.calls[0][1]).toContain(
      "Answer: Zozibini Tunzi | Asked: 2019",
    );
    const written = updates(queries).map((query) => query.payload);
    expect(written).toContainEqual(
      expect.objectContaining({
        is_time_sensitive: false,
        freshness_reason: null,
      }),
    );
    expect(written).toContainEqual(
      expect.objectContaining({
        is_time_sensitive: true,
        freshness_reason: "Miss Universe changes every year.",
        timeless_rewrite: {
          question: "Who won Miss Universe 2019?",
          answer: "Zozibini Tunzi",
        },
      }),
    );
  });

  it("returns AI errors without writing anything", async () => {
    const { host, queries } = signIn((query) =>
      query.action === "select" &&
      query.filters.some(([m, c]) => m === "is" && c === "topic")
        ? { data: rows }
        : undefined,
    );
    askForJson.mockResolvedValue({ error: "AI is busy" });
    expect(await tagUntagged(host)).toEqual({ error: "AI is busy" });
    expect(updates(queries)).toHaveLength(0);
  });
});

describe("checkFreshness", () => {
  it("checks never-checked tagged questions and never edits their text", async () => {
    const { host, queries } = signIn((query) =>
      query.action === "select" ? { data: rows } : undefined,
    );
    askForJson.mockResolvedValue({ data: { dated } });
    expect(await checkFreshness(host)).toEqual({ checked: 2, flagged: 1 });
    expect(queries[0].filters).toContainEqual([
      "is",
      "freshness_checked_at",
      null,
    ]);
    for (const query of updates(queries))
      expect(query.payload).not.toHaveProperty("text");
  });

  it("does nothing (and spends no AI) when everything is checked", async () => {
    const { host } = signIn(() => undefined);
    expect(await checkFreshness(host)).toEqual({ checked: 0, flagged: 0 });
    expect(askForJson).not.toHaveBeenCalled();
  });
});

describe("addFromBank", () => {
  it("brings time-sensitive questions in as pending with their reason; others approved", async () => {
    const original = (id: string, text: string, isTimeSensitive: boolean) => ({
      id,
      type: "typeanswer",
      text,
      body: null,
      options: null,
      answer: { value: "A", alts: [] },
      topic: "GK",
      times_played: 0,
      times_correct: 0,
      freshness_checked_at: "2026-11-01",
      is_time_sensitive: isTimeSensitive,
      freshness_reason: isTimeSensitive ? "Changes yearly." : null,
      timeless_rewrite: isTimeSensitive
        ? { question: "Who won Miss Universe 2019?", answer: "Zozibini Tunzi" }
        : null,
    });
    const { queries } = signIn((query) => {
      // The night's own rounds and questions, checked for repeats: none yet.
      if (hasEq(query, "night_id", NIGHT) && query.action === "select" && !hasEq(query, "id", ROUND)) return { data: [] };
      if (query.table === "rounds")
        return { data: { org_id: ORG, planned_count: 10, questions: [] } };
      if (query.table === "questions" && query.action === "select")
        return {
          data: [
            original(Q1, "Current Miss Universe?", true),
            original(Q2, "Capital of Kenya?", false),
          ],
        };
    });
    expect(await addFromBank(NIGHT, ROUND, [Q1, Q2])).toEqual({ added: 2 });
    const inserted = queries.find((query) => query.action === "insert")
      ?.payload as Record<string, unknown>[];
    expect(inserted[0]).toMatchObject({
      status: "pending",
      is_time_sensitive: true,
      freshness_reason: "Changes yearly.",
      ai_check: {
        verdict: "unsure",
        outOfDate: {
          reason: "Changes yearly.",
          rewrite: {
            question: "Who won Miss Universe 2019?",
            answer: "Zozibini Tunzi",
          },
        },
      },
    });
    expect(inserted[1]).toMatchObject({ status: "approved", ai_check: null });
  });
});
