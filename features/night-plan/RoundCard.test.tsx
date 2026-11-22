import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PlannedRound } from "./queries";
import { RoundCard } from "./RoundCard";

vi.mock("./actions", () => ({ removeRound: vi.fn() }));
vi.mock("@/features/question-bank/BankDialog", () => ({ BankDialog: () => <button type="button">Pick from your questions</button> }));
vi.mock("./RoundQuestions", () => ({ RoundQuestions: () => null }));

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
  it("offers the database first and AI second, to fill the gaps", async () => {
    const { onFillWithAi } = renderCard({ bankCount: 40 });
    const buttons = screen.getAllByRole("button").map((button) => button.textContent);
    expect(buttons.indexOf("Pick from your questions")).toBeLessThan(buttons.indexOf("Fill the gaps with AI"));
    expect(screen.queryByText(/Your database has/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Fill the gaps with AI" }));
    expect(onFillWithAi).toHaveBeenCalled();
  });

  it("hides the picker when the database has nothing for the topic, and suggests AI or writing your own", () => {
    renderCard({ bankCount: 0 });
    expect(screen.getByText("Your database has no Sport questions yet, so fill the gaps with AI or add your own.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pick from your questions" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fill the gaps with AI" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add question" })).toBeInTheDocument();
  });

  it("says when the database has too few for what's left, keeping the picker for those few", () => {
    renderCard({ bankCount: 4 });
    expect(screen.getByRole("button", { name: "Pick from your questions" })).toBeInTheDocument();
    expect(screen.getByText(/only 4 Sport questions, fewer than the 10/)).toBeInTheDocument();
  });

  it("stays quiet when the database count is unknown", () => {
    renderCard();
    expect(screen.queryByText(/Your database has/)).not.toBeInTheDocument();
  });
});
