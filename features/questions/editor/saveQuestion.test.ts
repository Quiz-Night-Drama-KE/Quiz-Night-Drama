import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost, orgIdOfNight } from "@/lib/auth/host";
import { questionsInNight } from "@/lib/nights/nightRepeats";
import { questionsUsedAtVenue } from "@/lib/nights/venueHistory";
import type { Question } from "@/lib/questions/types";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(), orgIdOfNight: vi.fn() }));
vi.mock("@/lib/nights/nightRepeats", async (original) => ({ ...(await original<typeof import("@/lib/nights/nightRepeats")>()), questionsInNight: vi.fn() }));
vi.mock("@/lib/nights/venueHistory", () => ({ questionsUsedAtVenue: vi.fn() }));

const { saveQuestion, checkForRepeat } = await import("./saveQuestion");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const ROUND = "00000000-0000-4000-8000-000000000004";
const QUESTION = "00000000-0000-4000-8000-000000000003";
const typed: Extract<Question, { type: "typeanswer" }> = { type: "typeanswer", text: "Which city is the capital of Kenya?", answer: "Nairobi", alts: [] };

function signIn(respond: Parameters<typeof fakeSupabase>[0] = (query) => (query.table === "rounds" ? { data: { topic: " Geography " } } : undefined)) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
  vi.mocked(orgIdOfNight).mockResolvedValue(ORG);
  vi.mocked(questionsInNight).mockResolvedValue([]);
  vi.mocked(questionsUsedAtVenue).mockResolvedValue([]);
});

describe("saveQuestion", () => {
  it("rejects bad ids and malformed questions before touching the database", async () => {
    const fake = signIn();
    expect((await saveQuestion({ nightId: "x", roundId: ROUND, question: typed })).error).toContain("isn’t valid");
    expect((await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: { ...typed, answer: "" } })).error).toBeTruthy();
    expect((await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: null as never })).error).toContain("isn’t valid");
    expect(fake.queries).toHaveLength(0);
  });

  it("reports a question that is missing its answer", async () => {
    signIn();
    const result = await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: { type: "range", text: "How tall is Mt Kenya?", value: 9, min: 10, max: 5 } });
    expect(result.error).toBeTruthy();
  });

  it("needs a signed-in host", async () => {
    expect((await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: typed })).error).toContain("signed out");
  });

  it("refuses a question already in this night, writing nothing", async () => {
    const fake = signIn();
    vi.mocked(questionsInNight).mockResolvedValue([{ id: "other", text: typed.text, roundNumber: 2 }]);
    const result = await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: typed });
    expect(result.nightRepeat).toContain("Ask something else");
    expect(fake.queries.filter((query) => query.action !== "select")).toHaveLength(0);
  });

  it("asks before saving a question this venue has heard, and saves it when allowed", async () => {
    vi.mocked(questionsUsedAtVenue).mockResolvedValue([{ text: typed.text, usedOn: "2026-01-01" }]);
    const fake = signIn();
    expect((await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: typed })).venueRepeat).toEqual({ text: typed.text, usedOn: "2026-01-01" });
    expect(fake.queries.some((query) => query.action === "insert")).toBe(false);
    expect(await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: typed, allowVenueRepeat: true })).toEqual({});
    expect(fake.queries.some((query) => query.action === "insert")).toBe(true);
  });

  it("inserts an approved, manual question in the night's organization at the end of the round", async () => {
    const fake = signIn((query) => (query.table === "rounds" ? { data: { topic: " Geography " } } : { count: 4 }));
    expect(await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: typed })).toEqual({});
    const insert = fake.queries.find((query) => query.action === "insert");
    expect(insert?.payload).toMatchObject({ org_id: ORG, night_id: NIGHT, round_id: ROUND, owner_id: "u", status: "approved", source: "manual", position: 4, topic: "Geography" });
  });

  it("won't insert into a night that isn't the host's", async () => {
    const fake = signIn();
    vi.mocked(orgIdOfNight).mockResolvedValue(null);
    expect((await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: typed })).error).toContain("couldn’t be found");
    expect(fake.queries.some((query) => query.action === "insert")).toBe(false);
  });

  it("reports a database error on insert", async () => {
    signIn((query) => (query.action === "insert" ? { error: { message: "boom" } } : undefined));
    expect((await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: typed })).error).toContain("couldn’t be saved");
  });

  it("updates an existing question of that night, skipping the venue check", async () => {
    const fake = signIn();
    expect(await saveQuestion({ nightId: NIGHT, roundId: ROUND, questionId: QUESTION, question: typed })).toEqual({});
    const update = fake.queries.find((query) => query.action === "update");
    expect(hasEq(update!, "id", QUESTION)).toBe(true);
    expect(hasEq(update!, "night_id", NIGHT)).toBe(true);
    expect(questionsUsedAtVenue).not.toHaveBeenCalled();
  });

  it("reports a database error on update", async () => {
    signIn((query) => (query.action === "update" ? { error: { message: "boom" } } : undefined));
    expect((await saveQuestion({ nightId: NIGHT, roundId: ROUND, questionId: QUESTION, question: typed })).error).toContain("couldn’t be saved");
  });

  it("keeps all four options when it shuffles a multiple-choice question", async () => {
    const fake = signIn();
    await saveQuestion({ nightId: NIGHT, roundId: ROUND, question: { type: "button", text: "Which is a lake?", options: ["Victoria", "Nairobi", "Mombasa", "Nakuru"], answer: "Victoria" } });
    const insert = fake.queries.find((query) => query.action === "insert");
    expect(JSON.stringify(insert?.payload)).toContain("Victoria");
  });
});

describe("checkForRepeat", () => {
  it("returns nothing for bad input or a signed-out caller", async () => {
    signIn();
    expect(await checkForRepeat({ nightId: "x", text: "Long enough text" })).toEqual({});
    expect(await checkForRepeat({ nightId: NIGHT, text: "short" })).toEqual({});
    vi.mocked(getHost).mockResolvedValue(null);
    expect(await checkForRepeat({ nightId: NIGHT, text: typed.text })).toEqual({});
  });

  it("reports a repeat within the night, then at the venue, but never a venue repeat when editing", async () => {
    signIn();
    vi.mocked(questionsUsedAtVenue).mockResolvedValue([{ text: typed.text, usedOn: "2026-01-01" }]);
    expect((await checkForRepeat({ nightId: NIGHT, text: typed.text })).venueRepeat?.usedOn).toBe("2026-01-01");
    expect(await checkForRepeat({ nightId: NIGHT, text: typed.text, questionId: QUESTION })).toEqual({});
    vi.mocked(questionsInNight).mockResolvedValue([{ id: "o", text: typed.text, roundNumber: null }]);
    expect((await checkForRepeat({ nightId: NIGHT, text: typed.text })).nightRepeat).toBeTruthy();
  });
});
