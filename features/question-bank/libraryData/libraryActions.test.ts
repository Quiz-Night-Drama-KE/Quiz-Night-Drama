import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import type { Question } from "@/lib/questions/types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { archiveLibraryQuestion, archiveLibraryQuestions, deleteArchivedQuestions, selectAllLibraryQuestions, restoreLibraryQuestions, restoreLibraryQuestion, deleteLibraryQuestion, keepLibraryQuestion, updateLibraryQuestion } = await import("./libraryActions");
const { revalidatePath } = await import("next/cache");

const ORG = "00000000-0000-4000-8000-000000000001";
const QUESTION = "00000000-0000-4000-8000-000000000003";

function signIn(respond?: Parameters<typeof fakeSupabase>[0]) {
  const fake = fakeSupabase(respond ?? (() => ({ data: [{ id: QUESTION }] })));
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "user-1" } as never);
  return fake;
}

const hasIn = (query: { filters: [string, ...unknown[]][] }, column: string, values: unknown[]) =>
  query.filters.some(([method, col, val]) => method === "in" && col === column && JSON.stringify(val) === JSON.stringify(values));

const INVALID = "Something in this question isn’t valid. Check each part and try again.";
const typeAnswer: Question = { type: "typeanswer", text: "Capital of Kenya?", answer: "Nairobi", alts: [] };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("updateLibraryQuestion", () => {
  it("rejects invalid input before checking the session", async () => {
    const result = await updateLibraryQuestion({ questionId: "nope", question: typeAnswer, topic: "" });
    expect(result.error).toMatch(/isn’t valid/);
    expect(getHost).not.toHaveBeenCalled();
  });

  it("rejects a question with a problem, such as a blank answer", async () => {
    const result = await updateLibraryQuestion({ questionId: QUESTION, question: { ...typeAnswer, answer: " " }, topic: "" });
    expect(result.error).toBe("Add the answer.");
    expect(getHost).not.toHaveBeenCalled();
  });

  it("applies the night plan's validation to every type", async () => {
    const bad: [Question, string][] = [
      [{ type: "button", text: "Q?", options: ["A", "B", "C", "C"], answer: "A" }, "Two of the options are the same."],
      [{ type: "checkbox", text: "Q?", options: ["A", "B", "C", "D"], answers: [] }, INVALID],
      [{ type: "reorder", text: "Q?", items: ["A", "A"] }, "Two items are the same."],
      [{ type: "range", text: "Q?", value: 10, min: 1, max: 5 }, "The correct number must sit inside the accepted range."],
      [{ type: "info", text: " ", body: "" }, "Add a title."],
    ];
    for (const [question, message] of bad) {
      const result = await updateLibraryQuestion({ questionId: QUESTION, question, topic: "" });
      expect(result.error, question.type).toBe(message);
    }
    expect(getHost).not.toHaveBeenCalled();
  });

  it("saves a question whose type changed, replacing its stored answer", async () => {
    const { queries } = signIn();
    for (const [question, expected] of [
      [{ type: "checkbox", text: "Q?", options: ["A", "B", "C", "D"], answers: ["A", "C"] }, { type: "checkbox", options: ["A", "B", "C", "D"], answer: { answers: ["A", "C"] } }],
      [{ type: "reorder", text: "Q?", items: ["A", "B", "C"] }, { type: "reorder", options: null, answer: { items: ["A", "B", "C"] } }],
      [{ type: "range", text: "Q?", value: 5, min: 1, max: 9, unit: "km" }, { type: "range", options: null, answer: { value: 5, min: 1, max: 9, unit: "km" } }],
      [{ type: "info", text: "Hello", body: "Happy hour" }, { type: "info", body: "Happy hour", answer: {} }],
    ] as [Question, object][]) {
      expect(await updateLibraryQuestion({ questionId: QUESTION, question, topic: "" })).toEqual({});
      expect(queries.at(-1)).toMatchObject({ action: "update", payload: expected });
      expect(hasEq(queries.at(-1)!, "org_id", ORG)).toBe(true);
    }
  });

  it("asks a signed-out host to log in", async () => {
    expect(await updateLibraryQuestion({ questionId: QUESTION, question: typeAnswer, topic: "" })).toEqual({ error: SIGNED_OUT });
  });

  it("saves the question and topic within the host's organization", async () => {
    const { queries } = signIn();
    const result = await updateLibraryQuestion({ questionId: QUESTION, question: { ...typeAnswer, text: "  Capital of Tanzania?  ", answer: "Dodoma" }, topic: "  Geography " });
    expect(result).toEqual({});
    expect(queries[0]).toMatchObject({ action: "update", payload: { type: "typeanswer", text: "Capital of Tanzania?", topic: "Geography", answer: { value: "Dodoma", alts: [] } } });
    expect(queries[0].payload).not.toHaveProperty("is_time_sensitive");
    expect(hasEq(queries[0], "org_id", ORG) && hasEq(queries[0], "id", QUESTION)).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/questions");
  });

  it("clears an empty topic and the out-of-date flag when fixing a flagged question", async () => {
    const { queries } = signIn();
    await updateLibraryQuestion({ questionId: QUESTION, question: typeAnswer, topic: " ", resolvesFlag: true });
    expect(queries[0].payload).toMatchObject({ topic: null, is_time_sensitive: false, freshness_reason: null, timeless_rewrite: null, ai_check: null });
  });

  it("keeps all four options of a multiple-choice question, with the answer among them", async () => {
    const { queries } = signIn();
    await updateLibraryQuestion({ questionId: QUESTION, question: { type: "button", text: "Q?", options: ["A", "B", "C", "D"], answer: "A" }, topic: "" });
    const payload = queries[0].payload as { options: string[]; answer: { value: string } };
    expect([...payload.options].sort()).toEqual(["A", "B", "C", "D"]);
    expect(payload.answer).toEqual({ value: "A" });
  });

  it("says so when the question isn't in the host's organization (no row changed)", async () => {
    signIn(() => ({ data: [] }));
    expect((await updateLibraryQuestion({ questionId: QUESTION, question: typeAnswer, topic: "" })).error).toMatch(/couldn’t be found/);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("reports a database failure", async () => {
    signIn(() => ({ error: { message: "x" } }));
    expect(await updateLibraryQuestion({ questionId: QUESTION, question: typeAnswer, topic: "" })).toEqual({ error: "The question couldn’t be saved. Try again." });
  });
});

describe("keepLibraryQuestion", () => {
  it("validates the id and the session", async () => {
    expect((await keepLibraryQuestion("nope")).error).toMatch(/couldn’t be found/);
    expect(await keepLibraryQuestion(QUESTION)).toEqual({ error: SIGNED_OUT });
  });

  it("clears the out-of-date flag for this organization's question", async () => {
    const { queries } = signIn();
    expect(await keepLibraryQuestion(QUESTION)).toEqual({});
    expect(queries[0]).toMatchObject({ action: "update", payload: { is_time_sensitive: false, freshness_reason: null, timeless_rewrite: null } });
    expect(hasEq(queries[0], "org_id", ORG) && hasEq(queries[0], "id", QUESTION)).toBe(true);
  });

  it("says so when nothing was changed", async () => {
    signIn(() => ({ data: [] }));
    expect((await keepLibraryQuestion(QUESTION)).error).toMatch(/couldn’t be found/);
  });
});

describe.each([
  ["archiveLibraryQuestion", archiveLibraryQuestion, "archived"],
  ["restoreLibraryQuestion", restoreLibraryQuestion, "restored"],
])("%s", (_name, action, word) => {
  it("validates the id and the session", async () => {
    expect((await action("nope")).error).toMatch(/couldn’t be found/);
    expect(await action(QUESTION)).toEqual({ error: SIGNED_OUT });
  });

  it("changes only this organization's question and refreshes the page", async () => {
    const { queries } = signIn();
    expect(await action(QUESTION)).toEqual({});
    expect(queries[0].action).toBe("update");
    expect(hasEq(queries[0], "org_id", ORG) && hasIn(queries[0], "id", [QUESTION])).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/questions");
  });

  it("says so when no row changed", async () => {
    signIn(() => ({ data: [] }));
    expect((await action(QUESTION)).error).toMatch(/couldn’t be found/);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("reports a database failure", async () => {
    signIn(() => ({ error: { message: "x" } }));
    expect(await action(QUESTION)).toEqual({ error: `The question couldn’t be ${word}. Try again.` });
  });
});

describe("archive and restore values", () => {
  it("archiving stamps archived_at and restoring clears it", async () => {
    const archive = signIn();
    await archiveLibraryQuestion(QUESTION);
    expect((archive.queries[0].payload as { archived_at: string }).archived_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    const restore = signIn();
    await restoreLibraryQuestion(QUESTION);
    expect(restore.queries[0].payload).toEqual({ archived_at: null });
  });
});

describe.each([
  ["archiveLibraryQuestions", archiveLibraryQuestions, "archived"],
  ["restoreLibraryQuestions", restoreLibraryQuestions, "restored"],
])("%s", (_name, action, word) => {
  const OTHER = "00000000-0000-4000-8000-000000000004";

  it("rejects an empty list, more than 5,000, or anything that isn't an id, before checking the session", async () => {
    expect((await action([])).error).toMatch(/couldn’t be found/);
    expect((await action(["nope"])).error).toMatch(/couldn’t be found/);
    const many = Array.from({ length: 5001 }, (_, index) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`);
    expect((await action(many)).error).toMatch(/couldn’t be found/);
    expect(getHost).not.toHaveBeenCalled();
    expect(await action([QUESTION])).toEqual({ error: SIGNED_OUT });
  });

  it("changes all the ids in one query, only in this organization, and refreshes the page", async () => {
    const { queries } = signIn();
    expect(await action([QUESTION, OTHER, QUESTION])).toEqual({});
    expect(queries).toHaveLength(1);
    expect(queries[0].action).toBe("update");
    expect(hasIn(queries[0], "id", [QUESTION, OTHER]) && hasEq(queries[0], "org_id", ORG)).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/questions");
  });

  it("says so when no row changed, and reports a database failure in the plural", async () => {
    signIn(() => ({ data: [] }));
    expect((await action([QUESTION])).error).toMatch(/couldn’t be found/);
    signIn(() => ({ error: { message: "x" } }));
    expect(await action([QUESTION])).toEqual({ error: `The questions couldn’t be ${word}. Try again.` });
  });

  it("archives with a timestamp and restores with null", async () => {
    const fake = signIn();
    await action([QUESTION]);
    const payload = (fake.queries[0].payload as { archived_at: string | null }).archived_at;
    if (word === "archived") expect(payload).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    else expect(payload).toBeNull();
  });
});

/** A question lookup, its uses count and the delete itself. */
function signInForDelete(over: { night?: { status: string; imported: boolean } | null; uses?: number; deleted?: unknown[]; deleteError?: boolean } = {}) {
  return signIn((query) => {
    if (query.table === "question_uses") return { count: over.uses ?? 0 };
    if (query.action === "delete") return over.deleteError ? { error: { message: "x" } } : { data: over.deleted ?? [{ id: QUESTION }] };
    return { data: { id: QUESTION, nights: over.night === undefined ? { status: "draft", imported: false } : over.night } };
  });
}

describe("deleteLibraryQuestion", () => {
  it("validates the id and the session", async () => {
    expect((await deleteLibraryQuestion("nope")).error).toMatch(/couldn’t be found/);
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({ error: SIGNED_OUT });
  });

  it("deletes a never-played question only within the host's organization", async () => {
    const { queries } = signInForDelete();
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({});
    const del = queries.find((query) => query.action === "delete");
    expect(del && hasEq(del, "org_id", ORG) && hasEq(del, "id", QUESTION)).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/questions");
  });

  it.each([
    ["a played night", { night: { status: "played", imported: false } }],
    ["an imported night", { night: { status: "draft", imported: true } }],
    ["a recorded use", { uses: 2 }],
  ])("refuses to delete a question from %s and points to Archive", async (_name, over) => {
    const { queries } = signInForDelete(over);
    expect((await deleteLibraryQuestion(QUESTION)).error).toMatch(/Archive it instead/);
    expect(queries.some((query) => query.action === "delete")).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("doesn't pretend to delete another organization's question", async () => {
    signIn(() => ({ data: null }));
    expect((await deleteLibraryQuestion(QUESTION)).error).toMatch(/couldn’t be found/);
  });

  it("reports a database failure", async () => {
    signInForDelete({ deleteError: true });
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({ error: "The question couldn’t be deleted. Try again." });
  });
});

describe("deleteArchivedQuestions", () => {
  const COPY = "00000000-0000-4000-8000-000000000009";

  it("validates the ids and the session", async () => {
    expect((await deleteArchivedQuestions([])).error).toMatch(/couldn’t be found/);
    expect(await deleteArchivedQuestions([QUESTION])).toEqual({ error: SIGNED_OUT });
  });

  it("deletes only archived questions in this organization, with their copies in past nights", async () => {
    const { queries } = signIn((query) => {
      if (query.action === "delete") return { data: [{ id: COPY }, { id: QUESTION }] };
      if (query.filters.some(([method, column]) => method === "in" && column === "copied_from")) return { data: [{ id: COPY }] };
      return { data: [{ id: QUESTION }] };
    });
    expect(await deleteArchivedQuestions([QUESTION])).toEqual({});
    const lookup = queries[0];
    expect(lookup.filters).toContainEqual(["not", "archived_at", "is", null]);
    expect(hasEq(lookup, "org_id", ORG)).toBe(true);
    const copies = queries[1];
    expect(copies.filters).toContainEqual(["or", "status.eq.played,imported.eq.true", { referencedTable: "nights" }]);
    const del = queries.find((query) => query.action === "delete")!;
    expect(hasIn(del, "id", [COPY, QUESTION]) && hasEq(del, "org_id", ORG)).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/questions");
  });

  it("deletes a past (played or imported) night once its last question is gone", async () => {
    const NIGHT = "00000000-0000-4000-8000-0000000000bb";
    const { queries } = signIn((query) => {
      if (query.table === "nights") return query.action === "delete" ? { data: [] } : { data: [{ id: NIGHT, questions: [{ count: 0 }] }] };
      if (query.action === "delete") return { data: [{ id: QUESTION, night_id: NIGHT }] };
      return { data: [{ id: QUESTION }] };
    });
    expect(await deleteArchivedQuestions([QUESTION])).toEqual({});
    const lookup = queries.find((query) => query.table === "nights" && query.action === "select")!;
    expect(lookup.filters).toContainEqual(["or", "status.eq.played,imported.eq.true"]);
    expect(hasEq(lookup, "org_id", ORG)).toBe(true);
    const nightDelete = queries.find((query) => query.table === "nights" && query.action === "delete")!;
    expect(hasIn(nightDelete, "id", [NIGHT])).toBe(true);
  });

  it("keeps a past night that still has questions", async () => {
    const { queries } = signIn((query) => {
      if (query.table === "nights") return { data: [{ id: "n", questions: [{ count: 3 }] }] };
      if (query.action === "delete") return { data: [{ id: QUESTION, night_id: "n" }] };
      return { data: [{ id: QUESTION }] };
    });
    await deleteArchivedQuestions([QUESTION]);
    expect(queries.some((query) => query.table === "nights" && query.action === "delete")).toBe(false);
  });

  it("deletes nothing when none of the questions is archived", async () => {
    const { queries } = signIn(() => ({ data: [] }));
    expect((await deleteArchivedQuestions([QUESTION])).error).toMatch(/couldn’t be found/);
    expect(queries.some((query) => query.action === "delete")).toBe(false);
  });

  it("reports a database failure", async () => {
    signIn((query) => (query.action === "delete" ? { error: { message: "x" } } : { data: [{ id: QUESTION }] }));
    expect(await deleteArchivedQuestions([QUESTION])).toEqual({ error: "The questions couldn’t be deleted. Try again." });
  });
});

describe("selectAllLibraryQuestions", () => {
  it("needs a session", async () => {
    expect(await selectAllLibraryQuestions({})).toEqual({ error: SIGNED_OUT });
  });

  it("returns every matching id in this organization, a page of rows at a time", async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) => ({ id: `id-${index}` }));
    const { queries } = signIn((query) => (query.filters.some(([method, from]) => method === "range" && from === 0) ? { data: firstPage } : { data: [{ id: "id-last" }] }));
    const result = await selectAllLibraryQuestions({ archived: true });
    expect(result.ids).toHaveLength(1001);
    expect(queries).toHaveLength(2);
    expect(hasEq(queries[0], "org_id", ORG)).toBe(true);
    expect(queries[0].filters).toContainEqual(["not", "archived_at", "is", null]);
  });

  it("refuses filters it can't read", async () => {
    expect((await selectAllLibraryQuestions({ type: "nope" } as never)).error).toMatch(/filters/);
  });
});
