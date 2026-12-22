import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(), orgIdOfNight: vi.fn(async () => ORG) }));
vi.mock("@/lib/actions/revalidate", () => ({ refresh: vi.fn(), shuffled: <T,>(items: T[]) => items }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/nights/venueHistory", () => ({ questionsUsedAtVenue: vi.fn(async () => []) }));
vi.mock("@/features/question-bank/tagging/topicTagging", () => ({ countUnchecked: vi.fn(async () => 0) }));

const { addRound, updateRound } = await import("./actions");
const { checkForRepeat, saveQuestion } = await import("@/features/questions/editor/saveQuestion");
const { addFromBank } = await import("@/features/question-bank/picker/addFromBankAction");
const { searchBank } = await import("@/features/question-bank/picker/actions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const ROUND_1 = "00000000-0000-4000-8000-000000000003";
const ROUND_2 = "00000000-0000-4000-8000-000000000004";
const PAST = "00000000-0000-4000-8000-000000000005";
const IN_ROUND_1 = "00000000-0000-4000-8000-000000000006";
const CAPITAL = "What is the capital of Kenya?";

/** A night whose round 1 ("Art") already asks the capital of Kenya; round 2 is empty. */
function signIn(extra: Parameters<typeof fakeSupabase>[0] = () => undefined) {
  const fake = fakeSupabase((query) => {
    const answer = extra(query);
    if (answer) return answer;
    if (query.table === "rounds" && hasEq(query, "id", ROUND_2)) return { data: { org_id: ORG, planned_count: 5, questions: [], topic: "Music" } };
    if (query.table === "rounds") return { data: [{ id: ROUND_1, position: 0, topic: "Art" }, { id: ROUND_2, position: 1, topic: "Music" }] };
    if (query.table === "questions" && hasEq(query, "night_id", NIGHT) && query.action === "select") return { data: [{ id: IN_ROUND_1, text: CAPITAL, round_id: ROUND_1 }] };
    return { data: [] };
  });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}

beforeEach(() => vi.clearAllMocks());

describe("one night never asks the same question twice", () => {
  it("writing your own: refuses a question another round asks, naming the round", async () => {
    const { queries } = signIn();
    const result = await saveQuestion({ nightId: NIGHT, roundId: ROUND_2, question: { type: "typeanswer", text: "What's the capital of Kenya", answer: "Nairobi", alts: [] } });
    expect(result.nightRepeat).toBe(`Round 1 already asks this: “${CAPITAL}”. Ask something else.`);
    expect(queries.some((query) => query.action === "insert")).toBe(false);
  });

  it("writing your own: says so as soon as the question is written, before Save", async () => {
    signIn();
    expect(await checkForRepeat({ nightId: NIGHT, text: "What's the capital of Kenya" })).toEqual({ nightRepeat: `Round 1 already asks this: “${CAPITAL}”. Ask something else.` });
    expect(await checkForRepeat({ nightId: NIGHT, text: "Who wrote Weep Not, Child?" })).toEqual({});
  });

  it("picking from your questions: the server refuses one already in the night", async () => {
    const { queries } = signIn((query) => {
      if (query.table === "questions" && hasEq(query, "org_id", ORG) && query.action === "select") return { data: [{ id: PAST, type: "typeanswer", text: CAPITAL, answer: { answers: ["Nairobi"] } }] };
    });
    const result = await addFromBank(NIGHT, ROUND_2, [PAST]);
    expect(result.error).toMatch(/^Round 1 already asks this/);
    expect(queries.some((query) => query.action === "insert")).toBe(false);
  });

  it("picking from your questions: the list leaves out what the night already asks", async () => {
    signIn((query) => {
      if (query.table === "questions" && hasEq(query, "org_id", ORG) && !hasEq(query, "night_id", NIGHT))
        return { data: [{ id: PAST, text: CAPITAL, night_id: "x", nights: { title: "Old", night_date: "2026-01-01", venue: null, status: "played" } }] };
    });
    const result = await searchBank(NIGHT, {});
    expect("items" in result && result.items).toEqual([]);
  });
});

describe("one topic per round", () => {
  const form = (topic: string) => {
    const data = new FormData();
    data.set("topic", topic);
    data.set("planned_count", "5");
    return data;
  };

  it("refuses a topic another round already has", async () => {
    const { queries } = signIn();
    const result = await addRound(NIGHT, {}, form("art"));
    expect(result.errors?.topic).toBe("Round 1 is already art. Choose another topic.");
    expect(queries.some((query) => query.action === "insert")).toBe(false);
  });

  it("allows a second General Knowledge round", async () => {
    const { queries } = signIn((query) => {
      if (query.table === "rounds" && query.action === "select") return { data: [{ topic: "General Knowledge", position: 0 }] };
    });
    const result = await addRound(NIGHT, {}, form("General Knowledge"));
    expect(result.errors).toBeUndefined();
    expect(queries.some((query) => query.table === "rounds" && query.action === "insert")).toBe(true);
  });
});

describe("editing a round", () => {
  const form = (topic: string, count: string) => {
    const data = new FormData();
    data.set("topic", topic);
    data.set("planned_count", count);
    return data;
  };
  const withQuestions = (count: number) => (query: { table: string; action: string }) =>
    query.table === "questions" && query.action === "select" ? { data: null, count } : undefined;

  it("grows a full round so more questions can go in", async () => {
    const { queries } = signIn(withQuestions(5) as never);
    const result = await updateRound(NIGHT, ROUND_2, {}, form("Music", "8"));
    expect(result.errors).toBeUndefined();
    const update = queries.find((query) => query.table === "rounds" && query.action === "update");
    expect(update?.payload).toMatchObject({ topic: "Music", planned_count: 8 });
  });

  it("won't shrink below the questions it has", async () => {
    const { queries } = signIn(withQuestions(5) as never);
    const result = await updateRound(NIGHT, ROUND_2, {}, form("Music", "3"));
    expect(result.errors?.planned_count).toBe("This round already has 5 questions. Delete some first to make it smaller.");
    expect(queries.some((query) => query.action === "update")).toBe(false);
  });

  it("keeps its own topic, but can't take another round's", async () => {
    signIn(withQuestions(0) as never);
    expect((await updateRound(NIGHT, ROUND_2, {}, form("Music", "5"))).errors).toBeUndefined();
    expect((await updateRound(NIGHT, ROUND_2, {}, form("Art", "5"))).errors?.topic).toBe("Round 1 is already Art. Choose another topic.");
  });
});
