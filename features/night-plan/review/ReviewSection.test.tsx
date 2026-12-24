import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedQuestion } from "../queries";
import { ReviewSection } from "./ReviewSection";

const checkAnswersWithAi = vi.fn<(nightId: string, ids: string[]) => Promise<{ error?: string; checked?: number }>>();
const applyAiSuggestion = vi.fn<(nightId: string, questionId: string) => Promise<{ error?: string }>>();
const approveQuestions = vi.fn<(nightId: string, ids: string[]) => Promise<{ error?: string }>>();
let finishFill: (result: { added?: number; error?: string }) => void = () => {};
vi.mock("@/features/ai/actions", () => ({
  prepareRoundFill: vi.fn(async () => ({ topic: "Geography", needed: 8, avoiding: 120 })),
  fillRoundWithAi: vi.fn(() => new Promise((resolve) => (finishFill = resolve))),
}));
vi.mock("@/features/ai/checkActions", () => ({
  checkAnswersWithAi: (nightId: string, ids: string[]) => checkAnswersWithAi(nightId, ids),
  applyAiSuggestion: (nightId: string, questionId: string) => applyAiSuggestion(nightId, questionId),
}));
const rejectQuestion = vi.fn<(nightId: string, questionId: string, reasons: string[], note: string) => Promise<{ error?: string }>>();
vi.mock("../questionActions", () => ({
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
const rounds = [{ id: "r1", number: 1, topic: "Geography", plannedCount: 10, aiNotes: "", checkin: null, questions: pending }];

/** Opens the review window the way a round's Review button does. */
async function openReview(roundId: string | null = "r1") {
  const { requestReview } = await import("./reviewRequest");
  act(() => requestReview(roundId));
  return screen.findByRole("dialog", { name: "Review questions" });
}

describe("ReviewSection", () => {
  beforeEach(() => {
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
    // Approving is moving on: no per-question Approve, no counter, no jump dots.
    expect(within(card).queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/approved/)).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("navigation", { name: "Jump to a question" })).not.toBeInTheDocument();

    await userEvent.click(within(dialog).getByRole("button", { name: "Next question" }));
    expect(within(dialog).getByRole("article", { name: "Question 2 of 2" })).toHaveTextContent("AI flagged this while writing it");
  });

  it("approves every question left and closes from the footer", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Approve and add 2 questions" }));
    await waitFor(() => expect(approveQuestions).toHaveBeenCalledWith(NIGHT, ["q1", "q2"]));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Review questions" })).not.toBeInTheDocument());
  });

  it("keeps the window open with the error when approving fails", async () => {
    approveQuestions.mockResolvedValue({ error: "Couldn’t approve. Try again." });
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Approve and add 2 questions" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Couldn’t approve.");
  });

  it("moves on to the next question after one is left out, and approves only what's left", async () => {
    const { rerender } = render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    // The question was left out (its window) and the page refreshed without it.
    rerender(<ReviewSection nightId={NIGHT} pending={[pending[1]]} rounds={rounds} />);
    expect(within(dialog).getByRole("article", { name: "Question 1 of 1" })).toHaveTextContent("Kenya's counties?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Approve and add 1 question" }));
    await waitFor(() => expect(approveQuestions).toHaveBeenCalledWith(NIGHT, ["q2"]));
  });

  it("uses AI's suggested answer", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    await userEvent.click(within(dialog).getByRole("button", { name: "Use “Gitega”" }));
    await waitFor(() => expect(applyAiSuggestion).toHaveBeenCalledWith(NIGHT, "q1"));
  });

  it("leaves the checking to the host: no AI check buttons, AI wrote these questions", async () => {
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const dialog = await openReview();
    expect(within(dialog).queryByRole("button", { name: /Check (all )?with AI|Check again/ })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Leave out this question" })).toBeInTheDocument();
  });

  it("opens on just the round that asked, so another round's questions wait their turn", async () => {
    const other = { ...pending[1], id: "q9", roundId: "r2", question: { ...pending[1].question, text: "Longest river?" } } as PlannedQuestion;
    const twoRounds = [...rounds, { id: "r2", number: 2, topic: "Rivers", plannedCount: 10, aiNotes: "", checkin: null, questions: [other] }];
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

describe("ReviewSection leaving out", () => {
  it("asks why, and sends the reasons and note when a question is left out", async () => {
    rejectQuestion.mockResolvedValue({});
    render(<ReviewSection nightId={NIGHT} pending={pending} rounds={rounds} />);
    const review = await openReview();
    await userEvent.click(within(review).getByRole("button", { name: "Leave out this question" }));
    const dialog = await screen.findByRole("dialog", { name: "Leave out this question?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Too hard" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Answer wrong or disputable" }));
    await userEvent.type(within(dialog).getByRole("textbox"), "Gitega since 2019");
    await userEvent.click(within(dialog).getByRole("button", { name: "Leave out" }));
    await waitFor(() => expect(rejectQuestion).toHaveBeenCalledWith(NIGHT, "q1", ["too_hard", "answer_wrong"], "Gitega since 2019"));
  });
});

describe("ReviewSection while AI writes", () => {
  it("opens straight away with what AI is doing, then gets out of the way", async () => {
    const { fillRoundWithProgress } = await import("./fillProgress");
    render(<ReviewSection nightId={NIGHT} pending={[]} rounds={rounds} />);
    let filling!: Promise<unknown>;
    act(() => {
      filling = fillRoundWithProgress(NIGHT, "r1");
    });
    const dialog = await screen.findByRole("dialog", { name: "Writing questions with AI" });
    expect(await within(dialog).findByText("AI is writing questions for Geography")).toBeInTheDocument();
    // The phone view repeats the current step above the full list.
    expect(within(dialog).getAllByText("Looking at the round: 8 questions to write").length).toBeGreaterThan(0);
    expect(within(dialog).getByText("120")).toBeInTheDocument();
    // The phone view repeats the current step above the full list.
    expect(within(dialog).getAllByText("Writing and checking 8 questions").length).toBeGreaterThan(0);
    await act(async () => {
      finishFill({ added: 8 });
      await filling;
    });
    expect(screen.queryByRole("dialog", { name: "Writing questions with AI" })).not.toBeInTheDocument();
  });
});
