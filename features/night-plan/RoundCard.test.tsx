import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PlannedRound } from "./queries";
import { RoundCard } from "./RoundCard";

vi.mock("./actions", () => ({ removeRound: vi.fn() }));
vi.mock("@/features/question-bank/BankDialog", () => ({ BankDialog: () => <button type="button">Pick from your questions</button> }));
vi.mock("./RoundQuestions", () => ({
  RoundQuestions: ({ defaultOpen }: { defaultOpen?: boolean }) => <p>Question list {defaultOpen ? "open" : "closed"}</p>,
}));

const round = { id: "r1", topic: "Sport", plannedCount: 10, questions: [] } as unknown as PlannedRound;

function renderCard(props: Partial<React.ComponentProps<typeof RoundCard>> = {}) {
  const onFillWithAi = vi.fn();
  render(
    <RoundCard
      nightId="n1"
      round={round}
      roundHandle={null}
      roundNumber={1}
      fillingRoundId={null}
      aiMessage={null}
      onFillWithAi={onFillWithAi}
      onAddQuestion={vi.fn()}
      onEditQuestion={vi.fn()}
      {...props}
    />,
  );
  return { onFillWithAi };
}

describe("RoundCard", () => {
  it("offers your past questions first and AI second, to fill the gaps", async () => {
    const { onFillWithAi } = renderCard();
    const buttons = screen.getAllByRole("button").map((button) => button.textContent);
    expect(buttons.indexOf("Pick from your questions")).toBeLessThan(buttons.indexOf("Autofill with AI"));
    await userEvent.click(screen.getByRole("button", { name: "Autofill with AI" }));
    expect(onFillWithAi).toHaveBeenCalled();
  });

  it("always offers the picker while the round has room, whatever its topic, with no topic-based hint", () => {
    renderCard();
    expect(screen.getByRole("button", { name: "Pick from your questions" })).toBeInTheDocument();
    expect(screen.queryByText(/Your database has/)).not.toBeInTheDocument();
  });

  it("keeps Autofill an outline button while AI writes, with a spinner and progress label", () => {
    renderCard({ fillingRoundId: "r1" });
    const button = screen.getByRole("button", { name: "Writing questions…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button.className).toContain("bg-white");
  });

  it("says where AI's questions went and opens the round's list on them", () => {
    const withQuestions = { ...round, questions: [{ id: "q1" }, { id: "q2" }] } as unknown as PlannedRound;
    renderCard({ round: withQuestions, aiMessage: { roundId: "r1", text: "AI added 7 questions to this round.", isError: false } });
    expect(screen.getByRole("status")).toHaveTextContent("AI added 7 questions to this round.");
    expect(screen.getByText("Question list open")).toBeInTheDocument();
  });
});
