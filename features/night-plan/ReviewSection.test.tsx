import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedQuestion } from "./queries";
import { ReviewSection } from "./ReviewSection";

const checkAnswersWithAi = vi.fn<(nightId: string, ids: string[]) => Promise<{ error?: string; checked?: number }>>();
const applyAiSuggestion = vi.fn<(nightId: string, questionId: string) => Promise<{ error?: string }>>();
const approveQuestions = vi.fn<(nightId: string, ids: string[]) => Promise<{ error?: string }>>();
vi.mock("@/features/ai/checkActions", () => ({
  checkAnswersWithAi: (nightId: string, ids: string[]) => checkAnswersWithAi(nightId, ids),
  applyAiSuggestion: (nightId: string, questionId: string) => applyAiSuggestion(nightId, questionId),
}));
const rejectQuestion = vi.fn<(nightId: string, questionId: string, reasons: string[], note: string) => Promise<{ error?: string }>>();
vi.mock("./questionActions", () => ({
  approveQuestions: (nightId: string, ids: string[]) => approveQuestions(nightId, ids),
  rejectQuestion: (nightId: string, questionId: string, reasons: string[], note: string) => rejectQuestion(nightId, questionId, reasons, note),
}));

const NIGHT = "11111111-1111-4111-8111-111111111111";
const pending: PlannedQuestion[] = [
  {
    id: "q1",
    roundId: "r1",
    status: "pending",
    source: "ai",
    question: { type: "typeanswer", text: "Political capital of Burundi?", answer: "Bujumbura", alts: [] },
    aiCheck: { verdict: "wrong", note: "Gitega became the political capital in 2019.", suggest: "Gitega", by: "checker", promptVersion: "test" },
  },
  {
    id: "q2",
    roundId: "r1",
    status: "pending",
    source: "ai",
    question: { type: "range", text: "Kenya's counties?", value: 47, min: 45, max: 49 },
    aiCheck: { verdict: "unsure", note: "AI wasn’t fully confident about this one.", suggest: "", by: "writer", promptVersion: "test" },
  },
];
const rounds = [{ id: "r1", number: 1, topic: "Geography", plannedCount: 10, aiNotes: "", questions: pending }];

describe("ReviewSection", () => {
  beforeEach(() => {
    checkAnswersWithAi.mockReset().mockResolvedValue({ checked: 2 });
    applyAiSuggestion.mockReset().mockResolvedValue({});
    approveQuestions.mockReset().mockResolvedValue({});
  });

  it("shows what AI said about each question", () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("AI thinks this answer is wrong");
    expect(first).toHaveTextContent("Gitega became the political capital in 2019.");
    expect(second).toHaveTextContent("AI flagged this while writing it");
  });

  it("uses AI's suggested answer", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    await userEvent.click(screen.getByRole("button", { name: "Use “Gitega”" }));
    await waitFor(() => expect(applyAiSuggestion).toHaveBeenCalledWith(NIGHT, "q1"));
  });

  it("checks one question, or all of them", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    await userEvent.click(within(screen.getAllByRole("listitem")[1]).getByRole("button", { name: "Check with AI" }));
    await waitFor(() => expect(checkAnswersWithAi).toHaveBeenCalledWith(NIGHT, ["q2"]));

    await userEvent.click(screen.getByRole("button", { name: "Check all with AI" }));
    await waitFor(() => expect(checkAnswersWithAi).toHaveBeenLastCalledWith(NIGHT, ["q1", "q2"]));
  });

  it("shows an AI error", async () => {
    checkAnswersWithAi.mockResolvedValue({ error: "AI is busy right now. Wait a minute and try again." });
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    await userEvent.click(screen.getByRole("button", { name: "Check all with AI" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("AI is busy right now.");
  });
});

describe("ReviewSection rejecting", () => {
  it("asks why, and sends the reasons and note with the rejection", async () => {
    rejectQuestion.mockResolvedValue({});
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    await userEvent.click(within(screen.getAllByRole("listitem")[0]).getByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog", { name: "Reject this question?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Too hard" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Answer wrong or disputable" }));
    await userEvent.type(within(dialog).getByRole("textbox"), "Gitega since 2019");
    await userEvent.click(within(dialog).getByRole("button", { name: "Reject question" }));
    await waitFor(() => expect(rejectQuestion).toHaveBeenCalledWith(NIGHT, "q1", ["too_hard", "answer_wrong"], "Gitega since 2019"));
  });
});
