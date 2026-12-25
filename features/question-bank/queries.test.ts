import { beforeEach, describe, expect, it, vi } from "vitest";
import { type FakeQuery, fakeSupabase } from "@/lib/testing/fakeSupabase";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { countLibraryViews, LIBRARY_PAGE_SIZE, listLibraryQuestions } = await import("./queries");

const ORG = "00000000-0000-4000-8000-000000000001";
const night = { title: "Quiz at The Arc", night_date: "2025-05-01", venue: "The Arc" };

const row = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  night_id: "n1",
  type: "typeanswer",
  text: `Question ${id}`,
  body: null,
  options: null,
  answer: { value: "Nairobi", alts: [] },
  topic: "Geography",
  times_played: 10,
  times_correct: 8,
  is_time_sensitive: false,
  freshness_reason: null,
  timeless_rewrite: null,
  nights: night,
  ...over,
});

const has = (query: FakeQuery, method: string, ...args: unknown[]) =>
  query.filters.some(([name, ...rest]) => name === method && args.every((arg, index) => JSON.stringify(rest[index]) === JSON.stringify(arg)));

/** Count queries have no ordering, range or id list; the difficulty scan reads a range of light rows; everything else loads rows. */
function signIn(options: { count?: number; rows?: unknown[]; light?: unknown[]; uses?: unknown[] }) {
  const fake = fakeSupabase((query) => {
    if (query.table === "question_uses") return { data: options.uses ?? [] };
    if (has(query, "in")) return { data: options.rows ?? [] };
    if (has(query, "range")) return { data: options.light ?? options.rows ?? [] };
    return { count: options.count ?? 0 };
  });
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}

beforeEach(() => vi.clearAllMocks());

describe("listLibraryQuestions", () => {
  it("returns nothing when signed out", async () => {
    vi.mocked(getHost).mockResolvedValue(null);
    expect(await listLibraryQuestions({}, 1)).toEqual({ items: [], total: 0, page: 1, pageCount: 1 });
  });

  it("looks at this organization's approved originals, whatever night they are in or none", async () => {
    const { queries } = signIn({ count: 0 });
    await listLibraryQuestions({}, 1);
    const [count] = queries;
    expect(has(count, "eq", "org_id", ORG)).toBe(true);
    expect(has(count, "eq", "status", "approved")).toBe(true);
    expect(has(count, "neq", "type", "info")).toBe(true);
    // Each question once: reused copies are left out.
    expect(has(count, "is", "copied_from", null)).toBe(true);
    // Approved questions written in nights still being planned, or kept after leaving their round, count too.
    expect(count.filters.some(([, , options]) => (options as { referencedTable?: string } | undefined)?.referencedTable === "nights")).toBe(false);
  });

  it("lists a question kept outside any night", async () => {
    signIn({ count: 1, rows: [row("q1", { night_id: null, nights: null })] });
    const { items } = await listLibraryQuestions({}, 1);
    expect(items[0]).toMatchObject({ id: "q1", nightId: null, fromTitle: "", canDelete: true });
  });

  it("hides archived questions by default and lists only archived ones with the filter", async () => {
    const hidden = signIn({ count: 0 });
    await listLibraryQuestions({}, 1);
    expect(has(hidden.queries[0], "is", "archived_at", null)).toBe(true);
    expect(has(hidden.queries[0], "not", "archived_at", "is", null)).toBe(false);
    const shown = signIn({ count: 1, rows: [row("q1", { archived_at: "2025-06-01T00:00:00Z" })] });
    const { items } = await listLibraryQuestions({ archived: true }, 1);
    for (const query of shown.queries.filter((entry) => entry.table === "questions")) {
      expect(has(query, "not", "archived_at", "is", null)).toBe(true);
      expect(has(query, "is", "archived_at", null)).toBe(false);
    }
    expect(items[0]).toMatchObject({ archivedAt: "2025-06-01T00:00:00Z" });
  });

  it("only allows deleting a question that isn't in a played or imported night", async () => {
    signIn({ count: 2, rows: [row("q1", { nights: { ...night, status: "played", imported: false } }), row("q2", { nights: { ...night, status: "draft", imported: false } })] });
    const { items } = await listLibraryQuestions({}, 1);
    expect(items.map((item) => item.canDelete)).toEqual([false, true]);
  });

  it("applies the search, topic, type and out-of-date filters in the database", async () => {
    const { queries } = signIn({ count: 1, rows: [row("q1")] });
    await listLibraryQuestions({ keyword: "nairobi", topic: "Geo_graphy", type: "button", outOfDate: true }, 1);
    for (const query of queries.filter((entry) => entry.table === "questions")) {
      expect(has(query, "ilike", "topic", String.raw`Geo\_graphy`)).toBe(true);
      expect(query.filters.some(([method, filter]) => method === "or" && String(filter).includes("text.ilike"))).toBe(true);
      expect(has(query, "eq", "type", "button")).toBe(true);
      expect(has(query, "eq", "is_time_sensitive", true)).toBe(true);
    }
  });

  it("pages through the results and works out the page count", async () => {
    const { queries } = signIn({ count: 45, rows: [row("q1")] });
    const page = await listLibraryQuestions({}, 3);
    expect(page).toMatchObject({ total: 45, page: 3, pageCount: 3 });
    expect(has(queries[1], "range", 2 * LIBRARY_PAGE_SIZE, 3 * LIBRARY_PAGE_SIZE - 1)).toBe(true);
  });

  it("clamps a page past the end to the last one", async () => {
    const { queries } = signIn({ count: 21, rows: [row("q1")] });
    expect((await listLibraryQuestions({}, 99)).page).toBe(2);
    expect(has(queries[1], "range", LIBRARY_PAGE_SIZE, 2 * LIBRARY_PAGE_SIZE - 1)).toBe(true);
  });

  it("shapes a row with its answer, play stats, flag and last use", async () => {
    signIn({
      count: 1,
      rows: [
        row("q1", {
          times_played: 8,
          times_correct: 2,
          is_time_sensitive: true,
          freshness_reason: "Leaders change.",
          timeless_rewrite: { question: "Who was president in 2022?", answer: "Uhuru" },
        }),
      ],
      uses: [
        { question_id: "q1", used_on: "2024-01-01", nights: { venue: "Old Pub" } },
        { question_id: "q1", used_on: "2025-06-01", nights: { venue: "The Arc" } },
      ],
    });
    const { items } = await listLibraryQuestions({}, 1);
    expect(items[0]).toMatchObject({
      id: "q1",
      answer: "Nairobi",
      topic: "Geography",
      difficulty: "hard",
      timesPlayed: 8,
      percentCorrect: 25,
      outOfDate: "Leaders change.",
      rewrite: { question: "Who was president in 2022?", answer: "Uhuru" },
      lastUsedOn: "2025-06-01",
      lastUsedVenue: "The Arc",
    });
  });

  it("carries when a played question changed type, and nothing otherwise", async () => {
    signIn({ count: 2, rows: [row("q1", { type_changed_at: "2026-11-01T00:00:00Z" }), row("q2", { type_changed_at: null })] });
    const { items } = await listLibraryQuestions({}, 1);
    expect(items.map((item) => item.typeChangedAt)).toEqual(["2026-11-01T00:00:00Z", null]);
  });

  it("falls back to the quiz's own date and venue when there's no use history, and to a default reason", async () => {
    signIn({ count: 1, rows: [row("q1", { times_played: 0, times_correct: 0, is_time_sensitive: true })] });
    const { items } = await listLibraryQuestions({}, 1);
    expect(items[0]).toMatchObject({ lastUsedOn: "2025-05-01", lastUsedVenue: "The Arc", percentCorrect: null, difficulty: null });
    expect(items[0].outOfDate).toMatch(/may have changed/);
  });

  it("leaves out rows that can't be read", async () => {
    signIn({ count: 2, rows: [row("q1"), row("q2", { answer: "not an object" })] });
    expect((await listLibraryQuestions({}, 1)).items.map((item) => item.id)).toEqual(["q1"]);
  });

  it("filters by measured difficulty, then loads only that page's questions in order", async () => {
    const light = [
      { id: "a", times_played: 10, times_correct: 9 },
      { id: "b", times_played: 10, times_correct: 1 },
      { id: "c", times_played: 10, times_correct: 8 },
      { id: "d", times_played: 1, times_correct: 1 },
    ];
    const { queries } = signIn({ light, rows: [row("c"), row("a")] });
    const page = await listLibraryQuestions({ difficulty: "easy" }, 1);
    expect(page.total).toBe(2);
    expect(queries.find((query) => has(query, "in", "id"))?.filters.find(([method]) => method === "in")?.[2]).toEqual(["a", "c"]);
    expect(page.items.map((item) => item.id)).toEqual(["a", "c"]);
  });

  it("puts the hardest first (lowest share right), with never-asked questions last", async () => {
    const light = [
      { id: "easy", times_played: 10, times_correct: 9 },
      { id: "new", times_played: 0, times_correct: 0 },
      { id: "hard", times_played: 10, times_correct: 1 },
    ];
    const { queries } = signIn({ light, rows: [row("easy"), row("new"), row("hard")] });
    const page = await listLibraryQuestions({ sort: "hardest" }, 1);
    expect(queries.find((query) => has(query, "in", "id"))?.filters.find(([method]) => method === "in")?.[2]).toEqual(["hard", "easy", "new"]);
    expect(page.items.map((item) => item.id)).toEqual(["hard", "easy", "new"]);
  });

  it("orders most asked in the database", async () => {
    const { queries } = signIn({ count: 1, rows: [row("a")] });
    await listLibraryQuestions({ sort: "most-asked" }, 1);
    expect(queries.some((query) => has(query, "order", "times_played", { ascending: false }))).toBe(true);
  });

  it("throws when the database fails, so the page shows its error state", async () => {
    const fake = fakeSupabase(() => ({ error: { message: "boom" } }));
    vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
    await expect(listLibraryQuestions({}, 1)).rejects.toThrow("Couldn't load your questions: boom");
  });
});

describe("countLibraryViews", () => {
  it("counts all, out-of-date and archived questions", async () => {
    const fake = fakeSupabase((query) => {
      if (has(query, "not", "archived_at")) return { count: 7 };
      if (has(query, "eq", "is_time_sensitive", true)) return { count: 2 };
      return { count: 45 };
    });
    vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
    expect(await countLibraryViews()).toEqual({ all: 45, outOfDate: 2, archived: 7 });
  });

  it("counts nothing when signed out", async () => {
    vi.mocked(getHost).mockResolvedValue(null);
    expect(await countLibraryViews()).toEqual({ all: 0, outOfDate: 0, archived: 0 });
  });
});
