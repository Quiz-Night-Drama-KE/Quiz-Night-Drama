import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { ReorderAnswer } from "../answers/ReorderAnswer";
import { TextAnswer } from "../answers/TextAnswer";

/** Phone layout guarantees for the answer controls: nothing overflows a 320px screen. */
describe("answer controls on small phones", () => {
  it("stacks the typed answer above a full-width Lock it in, so the box keeps its width", () => {
    const question = { number: 1, type: "typeanswer", text: "Capital?" } as unknown as CurrentQuestion;
    render(<TextAnswer question={question} onSave={vi.fn()} />);
    const submit = screen.getByRole("button", { name: "Lock it in" });
    expect(submit.closest("form")).toHaveClass("grid");
    expect(submit.closest("form")).not.toHaveClass("min-[400px]:flex");
    expect(submit).toHaveClass("w-full");
  });

  it("wraps long reorder items instead of pushing the drag handle off screen", () => {
    const question = { number: 2, type: "reorder", text: "Oldest first", items: ["The Treaty of Westphalia signed in Münster", "B"] } as unknown as CurrentQuestion;
    render(<ReorderAnswer question={question} onSave={vi.fn()} />);
    const item = screen.getByText("The Treaty of Westphalia signed in Münster");
    expect(item).toHaveClass("min-w-0", "wrap-break-word");
    expect(item.parentElement).toHaveClass("min-w-0");
  });
});
