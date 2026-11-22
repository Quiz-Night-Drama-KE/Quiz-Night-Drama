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
});
