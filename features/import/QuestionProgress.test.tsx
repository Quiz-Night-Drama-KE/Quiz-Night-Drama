import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QuestionProgress } from "./QuestionProgress";
import type { AiReviewProgress } from "./useAiReview";

const idle: AiReviewProgress = { isRunning: false, checked: 0, total: 0, failed: [], error: "" };

function renderProgress(overrides: Partial<React.ComponentProps<typeof QuestionProgress>> = {}) {
  const props = {
    total: 50,
    reviewed: 12,
    needLook: 3,
    cleanCount: 35,
    onApproveAll: vi.fn(),
    bulk: null,
    onUndoApproveAll: vi.fn(),
    reviewableCount: 38,
    ai: idle,
    onReviewWithAi: vi.fn(),
    onRetryAi: vi.fn(),
    ...overrides,
  };
  render(<QuestionProgress {...props} />);
  return props;
}

describe("QuestionProgress", () => {
  it("sums up the review in one line", () => {
    renderProgress();
    expect(screen.getByText(/12 of 50 reviewed/)).toHaveTextContent("12 of 50 reviewed, 3 need a look");
    expect(screen.getByRole("progressbar", { name: "Questions reviewed" })).toHaveAttribute("aria-valuenow", "12");
  });

  it("shows AI's progress while it checks", () => {
    renderProgress({ ai: { ...idle, isRunning: true, checked: 15, total: 38 } });
    expect(screen.getByRole("status")).toHaveTextContent("AI is checking 38 questions: 15 done…");
    expect(screen.getByRole("button", { name: "Review with AI" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Approve all" })).toBeDisabled();
  });

  it("reports Approve all with undo", async () => {
    const props = renderProgress({ bulk: { approved: Array.from({ length: 38 }, (_, index) => index), needLook: 12 } });
    expect(screen.getByRole("status")).toHaveTextContent("38 approved. 12 need a look.");
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(props.onUndoApproveAll).toHaveBeenCalled();
  });

  it("offers a retry when AI couldn't check some questions", async () => {
    const props = renderProgress({ ai: { ...idle, checked: 30, total: 30, failed: [1, 2], error: "AI is busy right now." } });
    expect(screen.getByText(/AI couldn’t check 2 questions\. AI is busy right now\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(props.onRetryAi).toHaveBeenCalled();
  });

  it("says what was left out automatically, apart from what the host reviewed", () => {
    renderProgress({ total: 10, reviewed: 4, needLook: 0, autoLeftOut: { duplicates: 3, missing: 1 } });
    expect(screen.getByText(/4 of 10 reviewed/)).toHaveTextContent("4 of 10 reviewed. 3 already in your library, 1 with no answer, left out automatically.");
  });

  it("says plainly when every question was left out automatically", () => {
    renderProgress({ total: 0, reviewed: 0, needLook: 0, autoLeftOut: { duplicates: 50, missing: 0 } });
    expect(screen.getByText(/50 already in your library/)).toHaveTextContent("50 already in your library, left out. Keep any you want.");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("hides the bulk actions once everything is decided", () => {
    renderProgress({ reviewed: 50, needLook: 0 });
    expect(screen.queryByRole("button", { name: "Approve all" })).not.toBeInTheDocument();
  });
});
