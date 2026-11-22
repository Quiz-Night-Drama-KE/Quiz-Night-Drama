import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QuestionProgress } from "./QuestionProgress";

function renderProgress(willFillWithAi: boolean, isFilling = false) {
  render(
    <QuestionProgress
      attention={[]}
      decided={0}
      undecided={1}
      position={0}
      decisions={{}}
      isFilling={isFilling}
      willFillWithAi={willFillWithAi}
      onApproveRemaining={() => {}}
      onJump={() => {}}
    />,
  );
}

describe("QuestionProgress approve-all button", () => {
  it("offers to fill and approve all answers", () => {
    renderProgress(true);
    expect(screen.getByRole("button", { name: "AI-fill & approve all answers" })).toBeInTheDocument();
  });

  it("shows AI working while it fills", () => {
    renderProgress(true, true);
    expect(screen.getByRole("button", { name: "AI is filling answers…" })).toBeDisabled();
  });
});
