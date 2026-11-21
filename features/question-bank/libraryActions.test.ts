import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq } from "@/features/live/fakeSupabase";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import type { Question } from "@/lib/questions/types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));

const { deleteLibraryQuestion, keepLibraryQuestion, updateLibraryQuestion } = await import("./libraryActions");
const { revalidatePath } = await import("next/cache");

const ORG = "00000000-0000-4000-8000-000000000001";
const QUESTION = "00000000-0000-4000-8000-000000000003";

function signIn(respond?: Parameters<typeof fakeSupabase>[0]) {
  const fake = fakeSupabase(respond ?? (() => ({ data: [{ id: QUESTION }] })));
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "user-1" } as never);
  return fake;
}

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
    expect(result.error).toBeTruthy();
    expect(getHost).not.toHaveBeenCalled();
  });

  it("won't edit info slides here", async () => {
    const result = await updateLibraryQuestion({ questionId: QUESTION, question: { type: "info", text: "Hello", body: "" }, topic: "" });
    expect(result).toEqual({ error: "Info slides can’t be edited here." });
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

describe("deleteLibraryQuestion", () => {
  it("validates the id and the session", async () => {
    expect((await deleteLibraryQuestion("nope")).error).toMatch(/couldn’t be found/);
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({ error: SIGNED_OUT });
  });

  it("deletes only within the host's organization", async () => {
    const { queries } = signIn();
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({});
    expect(queries[0].action).toBe("delete");
    expect(hasEq(queries[0], "org_id", ORG) && hasEq(queries[0], "id", QUESTION)).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/questions");
  });

  it("doesn't pretend to delete another organization's question", async () => {
    signIn(() => ({ data: [] }));
    expect((await deleteLibraryQuestion(QUESTION)).error).toMatch(/couldn’t be found/);
  });

  it("reports a database failure", async () => {
    signIn(() => ({ error: { message: "x" } }));
    expect(await deleteLibraryQuestion(QUESTION)).toEqual({ error: "The question couldn’t be deleted. Try again." });
  });
});
