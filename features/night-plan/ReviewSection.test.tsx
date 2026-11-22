import { act, render, screen, waitFor, within } from "@testing-library/react";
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

/** Opens the review window the way a round's Review button does. */
async function openReview(roundId: string | null = "r1") {
  const { requestReview } = await import("./reviewRequest");
  act(() => requestReview(roundId));
  return screen.findByRole("dialog", { name: "Review questions" });
}

describe("ReviewSection", () => {
  beforeEach(() => {
    checkAnswersWithAi.mockReset().mockResolvedValue({ checked: 2 });
    applyAiSuggestion.mockReset().mockResolvedValue({});
    approveQuestions.mockReset().mockResolvedValue({});
  });

  it("shows nothing on the page itself (each round has its own count), and reviews one question at a time", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    expect(screen.queryByText(/to review/)).not.toBeInTheDocument();
    expect(screen.queryByText("Political capital of Burundi?")).not.toBeInTheDocument();

    const dialog = await openReview();
    const card = within(dialog).getByRole("article", { name: "Question 1 of 2" });
    expect(card).toHaveTextContent("Political capital of Burundi?");
    expect(card).toHaveTextContent("AI thinks this answer is wrong");
    expect(card).toHaveTextContent("Gitega became the political capital in 2019.");
    expect(within(dialog).getByText("0 of 2 approved")).toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Next question" }));
    expect(within(dialog).getByRole("article", { name: "Question 2 of 2" })).toHaveTextContent("AI flagged this while writing it");
  });

  it("approves one question, then the next one takes its place", async () => {
    const { rerender } = render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(approveQuestions).toHaveBeenCalledWith(NIGHT, ["q1"]));

    // The page refreshes without the approved question.
    rerender(<ReviewSection nightId={NIGHT} pending={[pending[1]]} rounds={rounds} />);
    expect(within(dialog).getByText("1 of 2 approved")).toBeInTheDocument();
    expect(within(dialog).getByRole("article", { name: "Question 1 of 1" })).toHaveTextContent("Kenya's counties?");
  });

  it("doesn't count a rejected question as approved, but still moves on", async () => {
    const { rerender } = render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    // The question was rejected elsewhere (the Reject window) and the page refreshed without it.
    rerender(<ReviewSection nightId={NIGHT} pending={[pending[1]]} rounds={rounds} />);
    expect(within(dialog).getByText("0 of 2 approved")).toBeInTheDocument();
    expect(within(dialog).getByRole("article", { name: "Question 1 of 1" })).toHaveTextContent("Kenya's counties?");
  });

  it("approves them all at once", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Approve all" }));
    await waitFor(() => expect(approveQuestions).toHaveBeenCalledWith(NIGHT, ["q1", "q2"]));
  });

  it("uses AI's suggested answer", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Use “Gitega”" }));
    await waitFor(() => expect(applyAiSuggestion).toHaveBeenCalledWith(NIGHT, "q1"));
  });

  it("checks one question, or all of them", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Next question" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Check with AI" }));
    await waitFor(() => expect(checkAnswersWithAi).toHaveBeenCalledWith(NIGHT, ["q2"]));

    await userEvent.click(within(dialog).getByRole("button", { name: "Check all with AI" }));
    await waitFor(() => expect(checkAnswersWithAi).toHaveBeenLastCalledWith(NIGHT, ["q1", "q2"]));
  });

  it("shows an AI error", async () => {
    checkAnswersWithAi.mockResolvedValue({ error: "AI is busy right now. Wait a minute and try again." });
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Check all with AI" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("AI is busy right now.");
  });

  it("opens on just the round that asked, so another round's questions wait their turn", async () => {
    const other = { ...pending[1], id: "q9", roundId: "r2", question: { ...pending[1].question, text: "Longest river?" } } as PlannedQuestion;
    const twoRounds = [...rounds, { id: "r2", number: 2, topic: "Rivers", plannedCount: 10, aiNotes: "", questions: [other] }];
    render(<ReviewSection nightId={NIGHT} pending={[...pending, other]} rounds={twoRounds} />);
    const dialog = await openReview("r2");
    expect(within(dialog).getByRole("article", { name: "Question 1 of 1" })).toHaveTextContent("Longest river?");
  });

  it("keeps a line for waiting questions that aren't in any round", async () => {
    const loose = { ...pending[0], id: "q8", roundId: null } as PlannedQuestion;
    render(<ReviewSection nightId={NIGHT} pending={[loose]} rounds={rounds} />);
    expect(screen.getByText("1 question to review")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(await screen.findByRole("dialog", { name: "Review questions" })).toBeInTheDocument();
  });

});

describe("ReviewSection rejecting", () => {
  it("asks why, and sends the reasons and note with the rejection", async () => {
    rejectQuestion.mockResolvedValue({});
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const review = await openReview();
    await userEvent.click(within(review).getByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog", { name: "Reject this question?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Too hard" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Answer wrong or disputable" }));
    await userEvent.type(within(dialog).getByRole("textbox"), "Gitega since 2019");
    await userEvent.click(within(dialog).getByRole("button", { name: "Reject question" }));
    await waitFor(() => expect(rejectQuestion).toHaveBeenCalledWith(NIGHT, "q1", ["too_hard", "answer_wrong"], "Gitega since 2019"));
  });
});
