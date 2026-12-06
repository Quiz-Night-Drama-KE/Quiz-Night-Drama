import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeSupabase, type FakeQuery } from "@/features/live/fakeSupabase";
import { getHost } from "@/lib/auth/host";
import { UNIQUE_VIOLATION } from "@/lib/actions/common";
import { DEMO_ROUNDS } from "./demoNight";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(), orgIdOfNight: vi.fn() }));

const { createDemoNight } = await import("./actions");

const NIGHT = "00000000-0000-4000-8000-000000000002";
const ORG = "00000000-0000-4000-8000-000000000001";

function signIn(respond: (query: FakeQuery) => ReturnType<NonNullable<Parameters<typeof fakeSupabase>[0]>>) {
  const fake = fakeSupabase(respond);
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, userId: "user-1" } as never);
  return fake;
}

const happy = (query: FakeQuery) => {
  if (query.table === "nights" && query.action === "insert") return { data: { id: NIGHT } };
  if (query.table === "rounds") return { data: DEMO_ROUNDS.map((_, position) => ({ id: `round-${position}`, position })) };
  return undefined;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
});

describe("createDemoNight", () => {
  it("asks a signed-out host to log in", async () => {
    expect(await createDemoNight()).toEqual({ error: expect.stringContaining("signed out") });
  });

  it("makes a night with approved questions in two rounds, then opens it", async () => {
    const { queries } = signIn(happy);
    await expect(createDemoNight()).rejects.toThrow(`redirect:/nights/${NIGHT}`);

    const night = queries.find((query) => query.table === "nights")!.payload as Record<string, unknown>;
    expect(night).toMatchObject({ org_id: ORG, owner_id: "user-1", question_seconds: 20 });
    expect(night.venue && night.night_date && night.title).toBeTruthy();

    const rounds = queries.find((query) => query.table === "rounds")!.payload as { position: number; planned_count: number }[];
    expect(rounds.map((round) => round.position)).toEqual([0, 1]);
    expect(rounds.map((round) => round.planned_count)).toEqual(DEMO_ROUNDS.map((round) => round.questions.length));

    const questions = queries.find((query) => query.table === "questions")!.payload as Record<string, unknown>[];
    expect(questions).toHaveLength(DEMO_ROUNDS.flatMap((round) => round.questions).length);
    expect(questions.every((question) => question.status === "approved" && question.night_id === NIGHT && question.org_id === ORG)).toBe(true);
    expect(new Set(questions.map((question) => question.round_id))).toEqual(new Set(["round-0", "round-1"]));
    expect(new Set(questions.map((question) => question.type))).toEqual(new Set(["button", "typeanswer", "range"]));
  });

  it("moves to the next day when today already has a demo night", async () => {
    let attempts = 0;
    const { queries } = signIn((query) => {
      if (query.table === "nights" && query.action === "insert" && attempts++ === 0) return { error: { code: UNIQUE_VIOLATION, message: "duplicate" } };
      return happy(query);
    });
    await expect(createDemoNight()).rejects.toThrow("redirect:");
    const dates = queries.filter((query) => query.table === "nights" && query.action === "insert").map((query) => (query.payload as { night_date: string }).night_date);
    expect(dates).toHaveLength(2);
    expect(dates[1] > dates[0]).toBe(true);
  });

  it("removes the night and reports an error when the questions can't be saved", async () => {
    const { queries } = signIn((query) => (query.table === "questions" ? { error: { message: "boom" } } : happy(query)));
    expect(await createDemoNight()).toEqual({ error: "The demo night couldn’t be made. Try again." });
    expect(queries.some((query) => query.table === "nights" && query.action === "delete")).toBe(true);
  });

  it("reports an error when the night itself can't be saved", async () => {
    signIn((query) => (query.table === "nights" ? { error: { code: "XX000", message: "boom" } } : undefined));
    expect(await createDemoNight()).toEqual({ error: "The demo night couldn’t be made. Try again." });
  });
});
