import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost, orgIdOfNight } from "@/lib/auth/host";
import { SIGNED_OUT } from "@/lib/actions/common";
import { fakeSupabase, hasEq } from "@/features/live/fakeSupabase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(), orgIdOfNight: vi.fn() }));

const { keepDatedQuestion, applyTimelessRewrite } =
  await import("./questionActions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const QUESTION = "00000000-0000-4000-8000-000000000003";

function signIn(respond?: Parameters<typeof fakeSupabase>[0]) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({
    supabase: fake.supabase,
    orgId: ORG,
    userId: "user-1",
  } as never);
  vi.mocked(orgIdOfNight).mockResolvedValue(ORG);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("keepDatedQuestion", () => {
  it("validates ids before checking the session", async () => {
    expect(await keepDatedQuestion("nope", QUESTION)).toEqual({
      error: "That question couldn’t be found.",
    });
    expect(getHost).not.toHaveBeenCalled();
  });

  it("asks a signed-out host to login", async () => {
    expect(await keepDatedQuestion(NIGHT, QUESTION)).toEqual({
      error: SIGNED_OUT,
    });
  });

  it("won't touch another organization's night", async () => {
    const { queries } = signIn();
    vi.mocked(orgIdOfNight).mockResolvedValue(
      "00000000-0000-4000-8000-000000000099",
    );
    expect(await keepDatedQuestion(NIGHT, QUESTION)).toEqual({
      error: "This quiz night couldn’t be found.",
    });
    expect(queries).toHaveLength(0);
  });

  it("approves the question as it is", async () => {
    const { queries } = signIn();
    expect(await keepDatedQuestion(NIGHT, QUESTION)).toEqual({});
    expect(queries[0]).toMatchObject({
      action: "update",
      payload: { status: "approved" },
    });
    expect(
      hasEq(queries[0], "org_id", ORG) && hasEq(queries[0], "night_id", NIGHT),
    ).toBe(true);
  });
});

describe("applyTimelessRewrite", () => {
  const stored = (
    rewrite: unknown,
    type = "typeanswer",
    answer: unknown = { value: "Zozibini Tunzi", alts: ["Tunzi"] },
  ) => ({
    type,
    text: "Who is the current Miss Universe?",
    body: null,
    options: null,
    answer,
    timeless_rewrite: rewrite,
  });

  it("validates ids and the session", async () => {
    expect(await applyTimelessRewrite(NIGHT, "nope")).toEqual({
      error: "That question couldn’t be found.",
    });
    expect(await applyTimelessRewrite(NIGHT, QUESTION)).toEqual({
      error: SIGNED_OUT,
    });
  });

  it("replaces the text and answer with the rewording and approves it", async () => {
    const { queries } = signIn((query) =>
      query.action === "select"
        ? {
            data: stored({
              question: "Who won Miss Universe 2019?",
              answer: "Zozibini Tunzi",
            }),
          }
        : undefined,
    );
    expect(await applyTimelessRewrite(NIGHT, QUESTION)).toEqual({});
    expect(hasEq(queries[0], "org_id", ORG)).toBe(true);
    expect(queries[1]).toMatchObject({
      action: "update",
      payload: {
        text: "Who won Miss Universe 2019?",
        status: "approved",
        is_time_sensitive: false,
        timeless_rewrite: null,
        ai_check: null,
      },
    });
  });

  it("says so when there's no rewording", async () => {
    const { queries } = signIn((query) =>
      query.action === "select" ? { data: stored(null) } : undefined,
    );
    expect(await applyTimelessRewrite(NIGHT, QUESTION)).toEqual({
      error: "There’s no suggested rewording to use.",
    });
    expect(queries.filter((query) => query.action === "update")).toHaveLength(
      0,
    );
  });

  it("refuses a multiple-choice answer that isn't one of the options", async () => {
    signIn((query) =>
      query.action === "select"
        ? {
            data: {
              ...stored(
                { question: "Q 2019?", answer: "Someone else" },
                "button",
                { value: "A" },
              ),
              options: ["A", "B", "C", "D"],
            },
          }
        : undefined,
    );
    expect(await applyTimelessRewrite(NIGHT, QUESTION)).toEqual({
      error:
        "This rewording can’t be applied automatically. Edit the question instead.",
    });
  });
});
