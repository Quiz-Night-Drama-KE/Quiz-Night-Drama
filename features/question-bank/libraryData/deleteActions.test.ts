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

  it("deletes questions in this organization, archived or not, with their copies in any night", async () => {
    const { queries } = signIn((query) => {
      if (query.action === "delete") return { data: [{ id: COPY }, { id: QUESTION }] };
      if (query.filters.some(([method, column]) => method === "in" && column === "copied_from")) return { data: [{ id: COPY }] };
      return { data: [{ id: QUESTION }] };
    });
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({});
    const lookup = queries[0];
    expect(lookup.filters.some(([method, column]) => method === "not" && column === "archived_at")).toBe(false);
    expect(hasEq(lookup, "org_id", ORG)).toBe(true);
    expect(hasIn(queries[1], "copied_from", [QUESTION])).toBe(true);
    expect(queries[1].filters.some(([method]) => method === "or")).toBe(false);
    const del = queries.find((query) => query.action === "delete")!;
    expect(hasIn(del, "id", [COPY, QUESTION]) && hasEq(del, "org_id", ORG)).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/questions");
  });

  it("keeps a past (played or imported) night, even once its last question is gone", async () => {
    const { queries } = signIn((query) => (query.action === "delete" ? { data: [{ id: QUESTION }] } : { data: [{ id: QUESTION }] }));
    expect(await deleteLibraryQuestions([QUESTION])).toEqual({});
    expect(queries.some((query) => query.table === "nights" && query.action === "delete")).toBe(false);
  });

  it("refuses when the question or a copy was asked on a played night, deleting nothing", async () => {
    const { queries } = signIn((query) => (query.filters.some(([method, column, value]) => method === "eq" && column === "nights.status" && value === "played") ? { count: 1 } : { data: [{ id: QUESTION }] }));
    expect((await deleteLibraryQuestion(QUESTION)).error).toMatch(/played night/);
    expect(queries.filter((query) => query.action === "delete")).toHaveLength(0);
  });

  it("refuses while the question or a copy is in the night that's live, deleting nothing", async () => {
    const { queries } = signIn((query) => (query.filters.some(([method, column, value]) => method === "eq" && column === "nights.status" && value === "live") ? { count: 1 } : { data: [{ id: QUESTION }] }));
    expect((await deleteLibraryQuestion(QUESTION)).error).toMatch(/live/);
    expect(queries.some((query) => query.action === "delete")).toBe(false);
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
