import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const setPoints = vi.fn(async () => ({}));
vi.mock("../actions", () => ({ setMark: vi.fn(async () => ({})), setPoints: (...args: unknown[]) => setPoints(...(args as [])) }));

const { TeamMarkRow } = await import("./TeamMarkRow");

describe("TeamMarkRow for a question worth 2", () => {
  it("shows the music answer and lets the host give 0, 1 or 2 points", async () => {
    const run = vi.fn((action: () => Promise<{ error?: string }>) => void action());
    const answer = { teamId: "t", questionId: "q", payload: { value: ["Unbwogable", ""] }, isCloseMatch: false, autoCorrect: false, override: null, autoPoints: 1, maxPoints: 2 };
    render(<TeamMarkRow gameId="g" team={{ id: "t", name: "Cheetahs" }} questionId="q" answer={answer} maxPoints={2} isPending={false} run={run} />);

    expect(screen.getByText("Unbwogable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1 of 2 points" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /marked (right|wrong)/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "2 of 2 points" }));
    expect(setPoints).toHaveBeenCalledWith("g", "t", "q", 2, 2);
  });
});
