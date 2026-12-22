import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";
import { SIGNED_OUT } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
const askForJson = vi.fn();
vi.mock("@/lib/ai/client", () => ({ askForJson: (...args: unknown[]) => askForJson(...args) }));
vi.mock("@/lib/ai/usage", () => ({ withAiAllowance: (_host: unknown, _org: unknown, _feature: unknown, run: () => unknown) => run() }));

const { recheckLibraryQuestions } = await import("./recheckActions");

const ORG = "00000000-0000-4000-8000-000000000001";
const Q1 = "00000000-0000-4000-8000-000000000011";
const Q2 = "00000000-0000-4000-8000-000000000012";
const row = (id: string, text: string) => ({ id, type: "typeanswer", text, body: null, options: null, answer: { value: "x", alts: [] }, nights: { night_date: "2024-05-01" } });

function signIn(rows: unknown[]) {
  const fake = fakeSupabase((query) => (query.action === "select" ? { data: rows } : { data: [] }));
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("recheckLibraryQuestions", () => {
  it("validates the ids and the session", async () => {
    expect((await recheckLibraryQuestions([])) as { error: string }).toMatchObject({ error: expect.stringMatching(/couldn’t be found/) });
    expect(await recheckLibraryQuestions([Q1])).toEqual({ error: SIGNED_OUT });
  });

  it("asks AI again about the chosen questions, even checked ones, and flags or clears each", async () => {
    const { queries } = signIn([row(Q1, "Who is the current president?"), row(Q2, "Capital of Kenya?")]);
    askForJson.mockResolvedValue({ data: { dated: [{ n: 1, reason: "Presidents change", rewrite_question: "", rewrite_answer: "" }] } });
    expect(await recheckLibraryQuestions([Q1, Q2])).toEqual({ checked: 2, flagged: 1, leftOver: 0 });
    const lookup = queries[0];
    expect(hasEq(lookup, "org_id", ORG)).toBe(true);
    expect(lookup.filters.some(([method, column]) => method === "is" && column === "freshness_checked_at")).toBe(false);
    const updates = queries.filter((query) => query.action === "update");
    expect(updates.some((query) => hasEq(query, "id", Q1) && (query.payload as { is_time_sensitive: boolean }).is_time_sensitive)).toBe(true);
    expect(updates.some((query) => (query.payload as { is_time_sensitive: boolean }).is_time_sensitive === false)).toBe(true);
  });

  it("passes on AI's error, such as a used-up allowance", async () => {
    signIn([row(Q1, "Q")]);
    askForJson.mockResolvedValue({ error: "AI is busy. Try again." });
    expect(await recheckLibraryQuestions([Q1])).toEqual({ error: "AI is busy. Try again." });
  });

  it("says when none of the questions could be found", async () => {
    signIn([]);
    expect(await recheckLibraryQuestions([Q1])).toMatchObject({ error: expect.stringMatching(/couldn’t be found/) });
    expect(askForJson).not.toHaveBeenCalled();
  });
});
