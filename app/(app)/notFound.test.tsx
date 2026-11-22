import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock("@/features/night-plan/queries", () => ({ getNightPlan: vi.fn() }));
vi.mock("@/features/nights/queries", () => ({ listVenues: vi.fn(async () => []), listTopics: vi.fn(async () => []) }));
vi.mock("@/features/quiz/queries", () => ({ getPastQuiz: vi.fn() }));

const { getNightPlan } = await import("@/features/night-plan/queries");
const { getPastQuiz } = await import("@/features/quiz/queries");
const PlanPage = (await import("./plan/[nightId]/page")).default;
const PastQuizPage = (await import("./past-quizzes/[nightId]/page")).default;

const VALID_ID = "7f1c2a4e-3b5d-4c6e-8f90-1a2b3c4d5e6f";

/** Runs the async server component inside a page's Suspense boundary. */
async function renderInner(page: ReactElement<{ children: ReactElement }>) {
  const inner = page.props.children as ReactElement<Record<string, unknown>> & { type: (props: unknown) => Promise<unknown> };
  return inner.type(inner.props);
}

beforeEach(() => vi.clearAllMocks());

describe("plan/[nightId]", () => {
  it("shows 404 for a malformed id without querying", async () => {
    await expect(renderInner(PlanPage({ params: Promise.resolve({ nightId: "not-a-uuid" }) }))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getNightPlan).not.toHaveBeenCalled();
  });

  it("shows 404 when the night isn't visible (missing or another organization's)", async () => {
    vi.mocked(getNightPlan).mockResolvedValue(null);
    await expect(renderInner(PlanPage({ params: Promise.resolve({ nightId: VALID_ID }) }))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getNightPlan).toHaveBeenCalledWith(VALID_ID);
  });
});

describe("past-quizzes/[nightId]", () => {
  it("shows 404 for a malformed id without querying", async () => {
    await expect(renderInner(PastQuizPage({ params: Promise.resolve({ nightId: "123" }) }))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getPastQuiz).not.toHaveBeenCalled();
  });

  it("shows 404 when the quiz isn't visible (missing or another organization's)", async () => {
    vi.mocked(getPastQuiz).mockResolvedValue(null);
    await expect(renderInner(PastQuizPage({ params: Promise.resolve({ nightId: VALID_ID }) }))).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("where a played night lives", () => {
  const quiz = (imported: boolean) => ({ id: VALID_ID, imported, title: "Quiz", venue: null, nightDate: "2026-11-01", questionCount: 0, questions: [], summary: { percentCorrect: null, difficulty: { easy: 0, medium: 0, hard: 0 }, players: 0 } });

  it("sends a night run in the app from Past quizzes to Plan", async () => {
    vi.mocked(getPastQuiz).mockResolvedValue(quiz(false) as never);
    await expect(renderInner(PastQuizPage({ params: Promise.resolve({ nightId: VALID_ID }) }))).rejects.toThrow(`NEXT_REDIRECT:/plan/${VALID_ID}`);
  });

  it("shows a played app night in Plan, and sends an imported one to Past quizzes", async () => {
    vi.mocked(getNightPlan).mockResolvedValue({ status: "played" } as never);
    vi.mocked(getPastQuiz).mockResolvedValue(quiz(false) as never);
    const view = (await renderInner(PlanPage({ params: Promise.resolve({ nightId: VALID_ID }) }))) as ReactElement<{ quiz: { imported: boolean } }>;
    expect(view.props.quiz.imported).toBe(false);

    vi.mocked(getPastQuiz).mockResolvedValue(quiz(true) as never);
    await expect(renderInner(PlanPage({ params: Promise.resolve({ nightId: VALID_ID }) }))).rejects.toThrow(`NEXT_REDIRECT:/past-quizzes/${VALID_ID}`);
  });

  it("opens a live night read-only instead of its editable plan", async () => {
    vi.mocked(getNightPlan).mockResolvedValue({ status: "live" } as never);
    const view = (await renderInner(PlanPage({ params: Promise.resolve({ nightId: VALID_ID }) }))) as ReactElement;
    expect((view.type as { name: string }).name).toBe("LiveNightView");
  });
});
