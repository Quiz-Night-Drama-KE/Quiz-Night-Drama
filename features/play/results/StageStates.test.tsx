import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FinalWait, QuestionClosed, RoundMarked } from "./StageStates";

const team = { id: "t", name: "Brainiacs", avatar: 4, colour: 1, code: null };

describe("phone waiting states", () => {
  it("builds the wait for the winners after the last round", () => {
    const { container } = render(<FinalWait team={team} />);
    expect(screen.getByRole("heading", { name: "That’s a wrap!" })).toBeInTheDocument();
    expect(screen.getByText("Winners on the big screen")).toBeInTheDocument();
    expect(screen.getByText(/Open this page again any time/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("The winners are about to be announced on the big screen.");
    // The avatar stays still: no bounce on the live screens.
    expect(container.querySelector("svg[data-avatar]")).not.toHaveClass("motion-safe:animate-bounce");
  });

  it("celebrates a marked round", () => {
    render(<RoundMarked roundNumber={2} />);
    expect(screen.getByRole("heading", { name: "Round 3 marked" })).toBeInTheDocument();
    expect(screen.getByText("Scores coming up on the big screen")).toBeInTheDocument();
  });

  it("keeps the team's answer in view once a question closes", () => {
    render(<QuestionClosed team={team} myAnswer="B. Nairobi" />);
    expect(screen.getByText("Leaderboard on the big screen")).toHaveAttribute("role", "status");
    expect(screen.getByRole("region", { name: "Question closed" })).toHaveTextContent("You said: B. Nairobi");
  });
});
