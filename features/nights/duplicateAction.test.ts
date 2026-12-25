import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeQuery } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("@/lib/venues/ensureVenue", () => ({ ensureVenue: vi.fn(async () => {}) }));
const heardAtVenue = vi.fn(async (_supabase: unknown, _nightId: string) => [] as { text: string; usedOn: string }[]);
vi.mock("@/lib/nights/venueHistory", () => ({ questionsUsedAtVenue: (supabase: unknown, nightId: string) => heardAtVenue(supabase, nightId) }));

const { duplicateNight } = await import("./duplicateAction");

const ORG = "00000000-0000-4000-8000-000000000001";
const SOURCE = "00000000-0000-4000-8000-000000000002";
const COPY = "00000000-0000-4000-8000-000000000003";
const ROUND = "00000000-0000-4000-8000-000000000004";

const form = (values: Record<string, string> = {}) => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ venue: "Kilimani", night_date: "2027-01-08", title: "Friday quiz", ...values })) data.set(key, value);
  return data;
};

const question = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  round_id: ROUND,
  position: 0,
  created_at: "2026-01-01",
  type: "button",
  text: `Q ${id}`,
  body: null,
  options: ["A", "B", "C", "D"],
  answer: "A",
  topic: "Geography",
  times_played: 4,
  times_correct: 2,
  status: "approved",
  copied_from: null,
  freshness_checked_at: null,
  is_time_sensitive: false,
  freshness_reason: null,
  timeless_rewrite: null,
  ai_check: null,
  ...over,
});

function signIn(source: unknown, over: { nightError?: { code: string; message: string }; questionError?: boolean } = {}) {
  const fake = fakeSupabase((query: FakeQuery) => {
    if (query.table === "nights" && query.action === "select") return { data: source };
    if (query.table === "nights" && query.action === "insert") return over.nightError ? { data: null, error: over.nightError } : { data: { id: COPY } };
    if (query.table === "rounds" && query.action === "insert") {
      const rows = query.payload as { position: number }[];
      return { data: rows.map((row) => ({ id: `r${row.position}`, position: row.position })) };
    }
    if (query.table === "questions" && query.action === "insert") return over.questionError ? { error: { message: "x" } } : { data: [] };
    return { data: [] };
  });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}

const written = (queries: FakeQuery[], table: string, action: string) => queries.find((query) => query.table === table && query.action === action)?.payload as Record<string, unknown>[] & Record<string, unknown>;

beforeEach(() => vi.clearAllMocks());

describe("duplicateNight", () => {
  it("makes a new draft with the same rounds, questions and check-ins, each question pointing back to its original", async () => {
    const checkin = { question: "Coffee count?", answers: ["0", "1", "2", "Lost count"] };
    const source = { id: SOURCE, question_seconds: 25, checkin_tone: "workplace", rounds: [{ id: ROUND, position: 0, topic: "Kenya", planned_count: 10, ai_notes: "", checkin }], questions: [question("q2", { position: 1 }), question("q1", { copied_from: "orig" })] };
    const { queries } = signIn(source);
    expect(await duplicateNight(SOURCE, {}, form())).toEqual({ savedCount: 1, nightId: COPY });
    expect(written(queries, "nights", "insert")).toMatchObject({ venue: "Kilimani", night_date: "2027-01-08", title: "Friday quiz", question_seconds: 25, checkin_tone: "workplace", org_id: ORG });
    expect(written(queries, "rounds", "insert")).toEqual([{ topic: "Kenya", planned_count: 10, ai_notes: "", checkin, position: 0, night_id: COPY, org_id: ORG }]);
    const copies = written(queries, "questions", "insert");
    expect(copies.map((row) => [row.text, row.round_id, row.position, row.copied_from])).toEqual([
      ["Q q1", "r0", 0, "orig"],
      ["Q q2", "r0", 1, "q2"],
    ]);
  });

  it("puts round-less questions (imports) into rounds of 20, so the copy can go live", async () => {
    const loose = Array.from({ length: 25 }, (_, index) => question(`l${index}`, { round_id: null, position: index }));
    const { queries } = signIn({ id: SOURCE, question_seconds: 30, rounds: [], questions: loose });
    await duplicateNight(SOURCE, {}, form());
    expect(written(queries, "rounds", "insert").map((round) => [round.topic, round.planned_count])).toEqual([
      ["Round 1", 20],
      ["Round 2", 5],
    ]);
  });

  it("holds back possibly out-of-date questions for review", async () => {
    const { queries } = signIn({ id: SOURCE, question_seconds: 30, rounds: [{ id: ROUND, position: 0, topic: "Kenya", planned_count: 1, ai_notes: "" }], questions: [question("q1", { is_time_sensitive: true })] });
    await duplicateNight(SOURCE, {}, form());
    expect(written(queries, "questions", "insert")[0]).toMatchObject({ status: "pending" });
  });

  it("flags copies the new night's venue has already heard, for review, with when", async () => {
    heardAtVenue.mockResolvedValueOnce([{ text: "Which river is the longest in Kenya?", usedOn: "2026-10-12" }]);
    const { queries } = signIn({
      id: SOURCE,
      question_seconds: 30,
      rounds: [{ id: ROUND, position: 0, topic: "Kenya", planned_count: 2, ai_notes: "" }],
      questions: [question("q1", { text: "Which river is the longest in Kenya?" }), question("q2", { position: 1, text: "Name Kenya's highest mountain." })],
    });
    await duplicateNight(SOURCE, {}, form());
    expect(heardAtVenue).toHaveBeenCalledWith(expect.anything(), COPY);
    const [heard, fresh] = written(queries, "questions", "insert");
    expect(heard).toMatchObject({ status: "pending", ai_check: { verdict: "unsure", note: expect.stringMatching(/^Asked at this venue on 12 Oct 2026\./) } });
    expect(fresh).toMatchObject({ status: "approved", ai_check: null });
  });

  it("says when there's already a night at that venue on that date", async () => {
    signIn({ id: SOURCE, question_seconds: 30, rounds: [], questions: [] }, { nightError: { code: "23505", message: "duplicate" } });
    const { errors } = await duplicateNight(SOURCE, {}, form());
    // On the fields themselves, not a general form error.
    expect(errors?.night_date).toMatch(/already a quiz at Kilimani/);
    expect(errors?.venue).toBe("Or pick another venue for this date.");
    expect(errors?.form).toBeUndefined();
  });

  it("removes the new night again when its questions can't be copied", async () => {
    const { queries } = signIn({ id: SOURCE, question_seconds: 30, rounds: [{ id: ROUND, position: 0, topic: "Kenya", planned_count: 1, ai_notes: "" }], questions: [question("q1")] }, { questionError: true });
    expect((await duplicateNight(SOURCE, {}, form())).errors?.form).toBe("The night couldn’t be copied. Try again.");
    expect(queries.some((query) => query.table === "nights" && query.action === "delete")).toBe(true);
  });

  it("checks the night, the details and the session", async () => {
    expect((await duplicateNight("nope", {}, form())).errors?.form).toMatch(/couldn’t be found/);
    expect((await duplicateNight(SOURCE, {}, form({ venue: "" }))).errors?.venue).toBe("Enter the venue.");
    vi.mocked(getHost).mockResolvedValue(null);
    expect((await duplicateNight(SOURCE, {}, form())).errors?.form).toMatch(/signed out/);
  });
});
