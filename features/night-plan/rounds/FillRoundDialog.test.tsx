import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PlannedRound } from "../queries";
import { FillRoundDialog } from "./FillRoundDialog";

const round = { id: "r1", topic: "History", plannedCount: 5, questions: [{}, {}], aiNotes: "No politics after 2013" } as unknown as PlannedRound;

describe("FillRoundDialog", () => {
  it("asks what AI should know, starting from the round's saved notes, and says how many it will write", () => {
    render(<FillRoundDialog round={round} onClose={() => undefined} onWrite={() => undefined} />);
    expect(screen.getByRole("dialog", { name: "Write questions with AI" })).toHaveTextContent("AI will write 3 questions for History");
    expect(screen.getByLabelText(/Anything AI should know/)).toHaveValue("No politics after 2013");
  });

  it("writes with the notes the host typed", async () => {
    const onWrite = vi.fn();
    render(<FillRoundDialog round={round} onClose={() => undefined} onWrite={onWrite} />);
    const notes = screen.getByLabelText(/Anything AI should know/);
    await userEvent.clear(notes);
    await userEvent.type(notes, "Focus on the 1960s");
    await userEvent.click(screen.getByRole("button", { name: "Write 3 questions" }));
    expect(onWrite).toHaveBeenCalledWith("Focus on the 1960s");
  });

  it("stays closed without a round", () => {
    render(<FillRoundDialog round={null} onClose={() => undefined} onWrite={() => undefined} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
