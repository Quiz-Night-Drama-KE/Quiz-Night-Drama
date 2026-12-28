import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameDispute } from "../hostGameTypes";
import { DisputeCard } from "./DisputeCard";

const settleDispute = vi.fn();
vi.mock("../actions", () => ({ settleDispute: (...args: unknown[]) => settleDispute(...args) }));

const dispute = { id: "d1", teamId: "t1", questionId: "q1", status: "open", note: "", reply: "" } as unknown as GameDispute;
const team = { name: "Quizzards", avatar: 0, colour: 0 };

function renderCard(onSettled = vi.fn()) {
  const onSettle = (action: () => Promise<{ error?: string }>) => void action();
  render(<DisputeCard dispute={dispute} team={team} where={null} question={undefined} theirAnswer="Paris" onSettle={onSettle} onSettled={onSettled} />);
  return onSettled;
}

describe("DisputeCard", () => {
  beforeEach(() => settleDispute.mockReset());

  it("drops out as soon as its slide-out ends, without waiting for the server", async () => {
    let finishSaving = (_result: { error?: string }) => {};
    settleDispute.mockReturnValue(new Promise((resolve) => (finishSaving = resolve)));
    const onSettled = renderCard();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Award mark" })));
    // fact: jsdom has no AnimationEvent, so React listens for the prefixed name.
    const card = screen.getByRole("article");
    fireEvent.animationEnd(card);
    fireEvent(card, new Event("webkitAnimationEnd", { bubbles: true }));
    expect(onSettled).toHaveBeenCalledWith(true);
    await act(async () => finishSaving({}));
  });

  it("comes back when settling fails", async () => {
    settleDispute.mockResolvedValue({ error: "The flag couldn’t be settled. Try again." });
    const onSettled = renderCard();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Deny mark" })));
    expect(onSettled).toHaveBeenCalledWith(false);
    expect(screen.getByRole("article")).toHaveAttribute("aria-busy", "false");
  });
});
