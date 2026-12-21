import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QuestionProgress } from "./QuestionProgress";
import type { AiReviewProgress } from "./useAiReview";

const idle: AiReviewProgress = { isRunning: false, hasRun: false, steps: [], failed: 0, error: "" };

function renderProgress(overrides: Partial<React.ComponentProps<typeof QuestionProgress>> = {}) {
  const props = {
    total: 50,
    reviewed: 12,
    needLook: 3,
    ai: idle,
    onReviewWithAi: vi.fn(),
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

  it("offers Review all with AI until it has run, then says it's done", async () => {
    const props = renderProgress();
    await userEvent.click(screen.getByRole("button", { name: "Review all with AI" }));
    expect(props.onReviewWithAi).toHaveBeenCalled();
  });

  it("says AI filled in every answer once it has run, with no button, count or bar", () => {
    renderProgress({ ai: { ...idle, hasRun: true } });
    expect(screen.queryByText(/reviewed$|of 50 reviewed/)).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("AI reviewed every question and filled in the answers.");
    expect(screen.queryByRole("button", { name: "Review all with AI" })).not.toBeInTheDocument();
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

  it("hides Review all with AI once everything is decided", () => {
    renderProgress({ reviewed: 50, needLook: 0 });
    expect(screen.queryByRole("button", { name: "Review all with AI" })).not.toBeInTheDocument();
  });
});
