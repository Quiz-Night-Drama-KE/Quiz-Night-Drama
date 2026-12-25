import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost, orgIdOfNight } from "@/lib/auth/host";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(), orgIdOfNight: vi.fn() }));

const { approveQuestions, keepDatedQuestion, applyTimelessRewrite } = await import("./reviewActions");

const ORG = "00000000-0000-4000-8000-000000000001";
const NIGHT = "00000000-0000-4000-8000-000000000002";
const QUESTION = "00000000-0000-4000-8000-000000000003";

function signIn(respond: Parameters<typeof fakeSupabase>[0] = () => undefined) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "u" } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
  vi.mocked(orgIdOfNight).mockResolvedValue(ORG);
});

describe("approveQuestions", () => {
  it("needs ids and a signed-in host", async () => {
    expect((await approveQuestions(NIGHT, [])).error).toBeTruthy();
    expect((await approveQuestions(NIGHT, ["x"])).error).toBeTruthy();
    expect((await approveQuestions(NIGHT, [QUESTION])).error).toContain("signed out");
  });

  it("returns an error for a malformed night id instead of throwing", async () => {
    const fake = signIn();
    expect((await approveQuestions("not-a-uuid", [QUESTION])).error).toContain("couldn’t be found");
    expect(fake.queries).toHaveLength(0);
  });

  it("approves only pending questions of that night", async () => {
    const fake = signIn();
    expect(await approveQuestions(NIGHT, [QUESTION])).toEqual({});
    expect(hasEq(fake.queries[0], "night_id", NIGHT)).toBe(true);
    expect(hasEq(fake.queries[0], "status", "pending")).toBe(true);
  });

  it("reports a database error", async () => {
    signIn(() => ({ error: { message: "boom" } }));
    expect((await approveQuestions(NIGHT, [QUESTION])).error).toContain("couldn’t be approved");
  });
});

describe("keepDatedQuestion", () => {
  it("writes nothing for another organization's night", async () => {
    const fake = signIn();
    vi.mocked(orgIdOfNight).mockResolvedValue("other");
    expect((await keepDatedQuestion(NIGHT, QUESTION)).error).toContain("couldn’t be found");
    expect(fake.queries).toHaveLength(0);
  });

  it("scopes the write to the night and organization", async () => {
    const fake = signIn();
    expect(await keepDatedQuestion(NIGHT, QUESTION)).toEqual({});
    expect(hasEq(fake.queries[0], "org_id", ORG)).toBe(true);
    expect(hasEq(fake.queries[0], "night_id", NIGHT)).toBe(true);
  });
});

describe("applyTimelessRewrite", () => {
  it("writes nothing when the question isn't found or has no rewording", async () => {
    const fake = signIn();
    expect((await applyTimelessRewrite(NIGHT, QUESTION)).error).toBe("There’s no suggested rewording to use.");
    expect(fake.queries.every((query) => query.action === "select")).toBe(true);
    expect(hasEq(fake.queries[0], "org_id", ORG)).toBe(true);
  });

  it("rejects malformed ids", async () => {
    expect((await applyTimelessRewrite("x", QUESTION)).error).toContain("couldn’t be found");
  });
});
