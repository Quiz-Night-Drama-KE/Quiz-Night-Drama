import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";
import type { Question } from "@/lib/questions/types";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";

const mocks = vi.hoisted(() => ({ revalidatePath: vi.fn(), after: vi.fn(), catchUp: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/server", () => ({ after: mocks.after }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("@/features/question-bank/tagging/topicTagging", () => ({ catchUpQuestions: mocks.catchUp }));

const { importQuiz, listLibraryQuestionTexts } = await import("./importQuiz");

const ORG = "00000000-0000-4000-8000-000000000001";
const question: Question = { type: "typeanswer", text: "Which city is the capital of Kenya?", answer: "Nairobi", alts: [] };
const input = { title: " Friday quiz ", date: "2026-03-06", questions: [{ question, stats: { played: 10, correct: 7 } }] };

function signIn(respond?: Parameters<typeof fakeSupabase>[0]) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("importQuiz", () => {
  it.each([
    ["an empty title", { ...input, title: "  " }, "title"],
    ["no questions", { ...input, questions: [] }, "Approve at least one"],
    ["a malformed date", { ...input, date: "06/03/2026" }, "date"],
    ["a 31 February date", { ...input, date: "2026-02-31" }, "date"],
    ["more correct than played", { ...input, questions: [{ question, stats: { played: 1, correct: 2 } }] }, ""],
    ["501 questions", { ...input, questions: Array.from({ length: 501 }, () => ({ question })) }, "500"],
    ["null", null, ""],
  ])("rejects %s without touching the database", async (_label, bad, message) => {
    const fake = signIn();
    const result = await importQuiz(bad as never);
    expect(result.error).toBeTruthy();
    if (message) expect(result.error?.toLowerCase()).toContain(message.toLowerCase());
    expect(fake.rpc).not.toHaveBeenCalled();
  });

  it("rejects a question missing its answer", async () => {
    signIn();
    const bad = { ...input, questions: [{ question: { type: "range", text: "How tall is Mt Kenya?", value: 9, min: 10, max: 5 } }] };
    expect((await importQuiz(bad as never)).error).toBeTruthy();
  });

  it("needs a signed-in host", async () => {
    expect((await importQuiz(input as never)).error).toContain("signed out");
  });

  it("imports in one database call scoped to the organization, with the stats", async () => {
    const fake = signIn();
    expect(await importQuiz(input as never)).toEqual({});
    expect(fake.rpc).toHaveBeenCalledTimes(1);
    const [name, args] = fake.rpc.mock.calls[0] as unknown as [string, { quiz_org_id: string; quiz_title: string; played_on: string; quiz_questions: Record<string, unknown>[] }];
    expect(name).toBe("import_quiz");
    expect(args).toMatchObject({ quiz_org_id: ORG, quiz_title: "Friday quiz", played_on: "2026-03-06" });
    expect(args.quiz_questions[0]).toMatchObject({ times_played: 10, times_correct: 7 });
    expect(mocks.after).toHaveBeenCalled();
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/nights");
  });

  it("defaults missing stats to zero", async () => {
    const fake = signIn();
    await importQuiz({ ...input, questions: [{ question }] } as never);
    const args = fake.rpc.mock.calls[0][1] as { quiz_questions: Record<string, unknown>[] };
    expect(args.quiz_questions[0]).toMatchObject({ times_played: 0, times_correct: 0 });
  });

  it("returns a retry message on a database error and schedules nothing", async () => {
    const fake = signIn();
    fake.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect((await importQuiz(input as never)).error).toContain("couldn’t be imported");
    expect(mocks.after).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("listLibraryQuestionTexts", () => {
  it("is empty when signed out", async () => {
    expect(await listLibraryQuestionTexts()).toEqual([]);
  });

  it("lists the organization's non-info question texts", async () => {
    const fake = signIn(() => ({ data: [{ text: "One" }, { text: "Two" }] }));
    expect(await listLibraryQuestionTexts()).toEqual(["One", "Two"]);
    expect(fake.queries[0].filters).toContainEqual(["eq", "org_id", ORG]);
  });
});
