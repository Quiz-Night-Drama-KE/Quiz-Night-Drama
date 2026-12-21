import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { ReorderAnswer } from "./ReorderAnswer";

const question = { id: "q1", number: 3, type: "reorder", text: "Biggest first", items: ["Nakuru", "Nairobi", "Mombasa"] } as unknown as CurrentQuestion;

describe("ReorderAnswer", () => {
  it("moves items by a drag handle, not up and down arrows", () => {
    render(<ReorderAnswer question={question} onSave={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Move Nairobi" })).toBeVisible();
    expect(screen.queryByRole("button", { name: /up$|down$/ })).not.toBeInTheDocument();
  });

  it("submits the order on screen", async () => {
    const onSave = vi.fn();
    render(<ReorderAnswer question={question} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Submit this order" }));
    expect(onSave).toHaveBeenCalledWith(["Nakuru", "Nairobi", "Mombasa"]);
  });

  it("starts from the team's saved order", () => {
    render(<ReorderAnswer question={{ ...question, myAnswer: ["Nairobi", "Mombasa", "Nakuru"] }} onSave={vi.fn()} />);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["1Nairobi", "2Mombasa", "3Nakuru"]);
  });

  it("shows the order without handles once answering is closed", () => {
    render(<ReorderAnswer question={question} onSave={vi.fn()} disabled />);
    expect(screen.queryByRole("button", { name: /^Move/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit this order" })).toBeDisabled();
  });
});
