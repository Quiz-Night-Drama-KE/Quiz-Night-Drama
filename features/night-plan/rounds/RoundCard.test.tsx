import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PlannedRound } from "../queries";
import { RoundCard } from "./RoundCard";

vi.mock("../actions", () => ({ removeRound: vi.fn(), addRound: vi.fn(), updateRound: vi.fn() }));
const openLibrary = vi.fn();
vi.mock("@/features/question-bank/picker/BankDialog", () => ({
  BankDialog: ({ renderTrigger }: { renderTrigger: (open: () => void) => React.ReactNode }) => renderTrigger(openLibrary),
}));
vi.mock("./RoundQuestions", () => ({
  RoundQuestions: ({ isOpen }: { isOpen: boolean }) => <p>Question list {isOpen ? "open" : "closed"}</p>,
}));

const round = { id: "r1", topic: "Sport", plannedCount: 10, questions: [] } as unknown as PlannedRound;

function renderCard(props: Partial<React.ComponentProps<typeof RoundCard>> = {}) {
  const onFillWithAi = vi.fn();
  const onAddQuestion = vi.fn();
  render(
    <RoundCard
      nightId="n1"
      round={round}
      roundHandle={null}
      roundNumber={1}
      fillingRoundId={null}
      aiMessage={null}
      onFillWithAi={onFillWithAi}
      onAddQuestion={onAddQuestion}
      onEditQuestion={vi.fn()}
      {...props}
    />,
  );
  return { onFillWithAi, onAddQuestion };
}

describe("RoundCard", () => {
  it("has one Add questions button, with AI, by hand or from the library nested under it", async () => {
    const { onFillWithAi, onAddQuestion } = renderCard();
    expect(screen.queryByRole("button", { name: /Pick from your questions|Autofill with AI|^Add question$/ })).not.toBeInTheDocument();
    const add = screen.getByRole("button", { name: "Add questions" });

    await userEvent.click(add);
    await userEvent.click(await screen.findByRole("menuitem", { name: "With AI" }));
    expect(onFillWithAi).toHaveBeenCalled();

    await userEvent.click(add);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Create myself" }));
    expect(onAddQuestion).toHaveBeenCalled();

    await userEvent.click(add);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Pick from your library" }));
    expect(openLibrary).toHaveBeenCalled();
  });

  it("shows AI's progress on the button while it writes, and the menu waits", () => {
    renderCard({ fillingRoundId: "r1" });
    const button = screen.getByRole("button", { name: "Writing questions…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("offers nothing to add once the round is full", () => {
    renderCard({ round: { ...round, plannedCount: 1, questions: [{ id: "q1", status: "approved" }] } as unknown as PlannedRound });
    expect(screen.queryByRole("button", { name: "Add questions" })).not.toBeInTheDocument();
  });

  it("shows the round's list when it's the open one, without an extra message after AI fills it", () => {
    const withQuestions = { ...round, questions: [{ id: "q1", status: "pending" }, { id: "q2", status: "pending" }] } as unknown as PlannedRound;
    renderCard({ round: withQuestions, isQuestionsOpen: true, aiMessage: { roundId: "r1", text: "AI added 2 questions to this round.", isError: false } });
    expect(screen.queryByText("AI added 2 questions to this round.")).not.toBeInTheDocument();
    expect(screen.getByText("Question list open")).toBeInTheDocument();
  });

  it("shows how many of this round's questions are waiting, with Review opening the window on this round", async () => {
    const { useReviewRequest } = await import("../review/reviewRequest");
    const withQuestions = {
      ...round,
      questions: [
        { id: "q1", status: "pending" },
        { id: "q2", status: "approved" },
        { id: "q3", status: "pending" },
      ],
    } as unknown as PlannedRound;
    function Watcher() {
      const request = useReviewRequest();
      return <p>Asked for {request.roundId ?? "none"}</p>;
    }
    render(<Watcher />);
    renderCard({ round: withQuestions });
    expect(screen.getByText("2 questions to review")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(screen.getByText("Asked for r1")).toBeInTheDocument();
  });

  it("shows no review line when nothing in the round is waiting", () => {
    renderCard({ round: { ...round, questions: [{ id: "q1", status: "approved" }] } as unknown as PlannedRound });
    expect(screen.queryByText(/to review/)).not.toBeInTheDocument();
  });

  it("still shows when AI couldn't fill the round", () => {
    renderCard({ aiMessage: { roundId: "r1", text: "AI is busy right now.", isError: true } });
    expect(screen.getByRole("alert")).toHaveTextContent("AI is busy right now.");
  });

  it("once full, offers Add more questions, which opens Edit round on the number of questions", async () => {
    const full = { ...round, plannedCount: 2, aiNotes: "", checkin: null, questions: [{ id: "a" }, { id: "b" }] } as unknown as PlannedRound;
    renderCard({ round: full });
    expect(screen.queryByRole("button", { name: "Add questions" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add more questions" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit round 1" });
    expect(dialog).toHaveTextContent("It has all 2 of its questions. Raise the number to add more.");
    expect(screen.getByRole("spinbutton", { name: /Number of questions/ })).toHaveFocus();
  });

  it("keeps Edit round and Remove round behind the round's ⋮ menu", async () => {
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: "More actions for round 1" }));
    expect(await screen.findByRole("menuitem", { name: "Edit round" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("menuitem", { name: "Remove round" }));
    expect(await screen.findByRole("alertdialog", { name: "Remove round 1: Sport?" })).toBeInTheDocument();
  });
});
