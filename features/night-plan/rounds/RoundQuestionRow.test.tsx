import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedQuestion } from "../queries";

const keepDatedQuestion = vi.fn();
const applyTimelessRewrite = vi.fn();
vi.mock("../questionActions", () => ({
  deleteQuestion: vi.fn(),
  keepDatedQuestion: (...args: unknown[]) => keepDatedQuestion(...args),
  applyTimelessRewrite: (...args: unknown[]) => applyTimelessRewrite(...args),
}));

import { RoundQuestionRow } from "./RoundQuestionRow";

const NIGHT = "night-1";
const flagged: PlannedQuestion = {
  id: "q1",
  roundId: "r1",
  status: "pending",
  source: "manual",
  question: {
    type: "typeanswer",
    text: "Who is the current Miss Universe?",
    answer: "Zozibini Tunzi",
    alts: [],
  },
  aiCheck: {
    verdict: "unsure",
    note: "May be out of date: Miss Universe changes every year.",
    suggest: "",
    by: "checker",
    promptVersion: "freshness-1",
    outOfDate: {
      reason: "Miss Universe changes every year.",
      rewrite: {
        question: "Who won Miss Universe 2019?",
        answer: "Zozibini Tunzi",
      },
    },
  },
};

describe("RoundQuestionRow out-of-date questions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    keepDatedQuestion.mockResolvedValue({});
    applyTimelessRewrite.mockResolvedValue({ error: "Try again." });
  });

  it("shows the chip, the reason and the suggested rewording", () => {
    render(
      <RoundQuestionRow
        nightId={NIGHT}
        item={flagged}
        handle={null}
        questionNumber={3}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText("May be out of date")).toBeInTheDocument();
    expect(
      screen.getByText("Miss Universe changes every year."),
    ).toBeInTheDocument();
    expect(screen.getByText("Who won Miss Universe 2019?")).toBeInTheDocument();
    expect(screen.queryByText("To review")).not.toBeInTheDocument();
  });

  it("keeps, rewords and edits", async () => {
    const onEdit = vi.fn();
    render(
      <RoundQuestionRow
        nightId={NIGHT}
        item={flagged}
        handle={null}
        questionNumber={3}
        onEdit={onEdit}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Keep question 3 as it is" }),
    );
    expect(keepDatedQuestion).toHaveBeenCalledWith(NIGHT, "q1");
    await userEvent.click(
      screen.getByRole("button", {
        name: "Use suggested rewording for question 3",
      }),
    );
    expect(applyTimelessRewrite).toHaveBeenCalledWith(NIGHT, "q1");
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    await userEvent.click(
      screen.getByRole("button", { name: "Edit question 3" }),
    );
    expect(onEdit).toHaveBeenCalled();
  });

  it("shows nothing extra once approved, or for an ordinary pending question", () => {
    const { rerender } = render(
      <RoundQuestionRow
        nightId={NIGHT}
        item={{ ...flagged, status: "approved" }}
        handle={null}
        questionNumber={3}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.queryByText("May be out of date")).not.toBeInTheDocument();
    rerender(
      <RoundQuestionRow
        nightId={NIGHT}
        item={{ ...flagged, aiCheck: null }}
        handle={null}
        questionNumber={3}
        onEdit={vi.fn()}
      />,
    );
    // The round counts questions to review, so the row itself has no chip.
    expect(screen.queryByText("To review")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Keep/ }),
    ).not.toBeInTheDocument();
  });
});

describe("RoundQuestionRow out-of-date flag from the question's own columns", () => {
  it("keeps the chip after a later AI check replaced the stored note", () => {
    render(
      <RoundQuestionRow
        nightId={NIGHT}
        item={{ ...flagged, aiCheck: { verdict: "ok", note: "", suggest: "", by: "checker" } as PlannedQuestion["aiCheck"], outOfDate: { reason: "Miss Universe changes every year.", rewrite: null } }}
        handle={null}
        questionNumber={3}
        onEdit={vi.fn()}
      />,
    );
    expect(screen.getByText("May be out of date")).toBeInTheDocument();
  });
});

describe("RoundQuestionRow details", () => {
  const rowFor = (question: PlannedQuestion["question"]) => <RoundQuestionRow nightId={NIGHT} item={{ ...flagged, aiCheck: null, question }} handle={null} questionNumber={1} onEdit={() => {}} />;

  it("leads with the answer, as the question library does", () => {
    render(rowFor({ type: "button", text: "Capital?", options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru"], answer: "Nairobi" }));
    expect(screen.getByText("Answer:", { exact: false }).parentElement).toHaveTextContent("Answer: Nairobi");
  });

  it("shows no question type, not even for True/False", () => {
    render(rowFor({ type: "button", text: "Is it?", options: ["True", "False"], answer: "True" }));
    expect(screen.queryByText("True or false")).not.toBeInTheDocument();
    expect(screen.queryByText("Button")).not.toBeInTheDocument();
  });

  it("shows no answer line or type for an info slide, poll or not", () => {
    const { unmount } = render(rowFor({ type: "info", text: "Best snack?", body: "", checkin: { on: true, options: ["Chips", "Nuts"] } }));
    expect(screen.queryByText("Poll")).not.toBeInTheDocument();
    expect(screen.queryByText("Answer:", { exact: false })).not.toBeInTheDocument();
    unmount();
    render(rowFor({ type: "info", text: "Happy hour", body: "" }));
    expect(screen.queryByText("Info slide")).not.toBeInTheDocument();
  });
});
