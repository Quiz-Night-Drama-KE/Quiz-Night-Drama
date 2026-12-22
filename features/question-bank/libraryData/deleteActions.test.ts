import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { deleteLibraryQuestion, deleteLibraryQuestions } = await import("./deleteActions");
const { revalidatePath } = await import("next/cache");

const ORG = "00000000-0000-4000-8000-000000000001";
const QUESTION = "00000000-0000-4000-8000-000000000003";
const COPY = "00000000-0000-4000-8000-000000000009";

function signIn(respond: Parameters<typeof fakeSupabase>[0]) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "user-1" } as never);
  return fake;
}

const hasIn = (query: { filters: [string, ...unknown[]][] }, column: string, values: unknown[]) =>
  query.filters.some(([method, col, val]) => method === "in" && col === column && JSON.stringify(val) === JSON.stringify(values));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("deleteLibraryQuestions", () => {
  it("validates the ids and the session", async () => {
    expect((await deleteLibraryQuestions([])).error).toMatch(/couldn’t be found/);
    expect((await deleteLibraryQuestion("nope")).error).toMatch(/couldn’t be found/);
    expect(await deleteLibraryQuestions([QUESTION])).toEqual({ error: SIGNED_OUT });
  });

  it("deletes questions from played or imported quizzes in this organization, archived or not, with their copies", async () => {
    const { queries } = signIn((query) => {
      if (query.action === "delete") return { data: [{ id: COPY }, { id: QUESTION }] };
      if (query.filters.some(([method, column]) => method === "in" && column === "copied_from")) return { data: [{ id: COPY }] };
      return { data: [{ id: QUESTION }] };
    });
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({});
    const lookup = queries[0];
    expect(lookup.filters.some(([method, column]) => method === "not" && column === "archived_at")).toBe(false);
    expect(hasEq(lookup, "org_id", ORG)).toBe(true);
    expect(queries[1].filters).toContainEqual(["or", "status.eq.played,imported.eq.true", { referencedTable: "nights" }]);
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
    expect(await deleteLibraryQuestions([QUESTION])).toEqual({});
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
    await deleteLibraryQuestions([QUESTION]);
    expect(queries.some((query) => query.table === "nights" && query.action === "delete")).toBe(false);
  });

  it("doesn't pretend to delete another organization's question", async () => {
    const { queries } = signIn(() => ({ data: [] }));
    expect((await deleteLibraryQuestion(QUESTION)).error).toMatch(/couldn’t be found/);
    expect(queries.some((query) => query.action === "delete")).toBe(false);
  });

  it("reports a database failure, singular or plural", async () => {
    const OTHER = "00000000-0000-4000-8000-000000000004";
    signIn((query) => (query.action === "delete" ? { error: { message: "x" } } : { data: [{ id: QUESTION }] }));
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({ error: "The question couldn’t be deleted. Try again." });
    expect(await deleteLibraryQuestions([QUESTION, OTHER])).toEqual({ error: "The questions couldn’t be deleted. Try again." });
  });
});
