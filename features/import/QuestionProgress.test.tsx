import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QuestionProgress } from "./QuestionProgress";

function renderProgress(willFillWithAi: boolean, isFilling = false) {
  render(
    <QuestionProgress
      attention={[]}
      counts={{ ready: 0, review: 1, duplicate: 0, missing: 0 }}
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
  it("says AI will fill answers when some are missing", () => {
    renderProgress(true);
    expect(screen.getByRole("button", { name: "AI-fill & approve all" })).toBeInTheDocument();
  });

  it("just approves when every answer is there", () => {
    renderProgress(false);
    expect(screen.getByRole("button", { name: "Approve all remaining" })).toBeInTheDocument();
  });

  it("shows AI working while it fills", () => {
    renderProgress(true, true);
    expect(screen.getByRole("button", { name: "AI is filling answers…" })).toBeDisabled();
  });
});
