import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlannedRound } from "../queries";

const fillRoundWithAi = vi.fn<(nightId: string, roundId: string) => Promise<{ error?: string; added?: number }>>();
vi.mock("@/features/ai/actions", () => ({
  prepareRoundFill: async () => ({ topic: "Music", needed: 5, avoiding: 0 }),
  fillRoundWithAi: (nightId: string, roundId: string) => fillRoundWithAi(nightId, roundId),
}));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const requestReview = vi.fn();
vi.mock("../review/reviewRequest", () => ({ requestReview: (roundId: string | null) => requestReview(roundId) }));

const { FillRoundsWithAi } = await import("./FillRoundsWithAi");

const round = (id: string, topic: string, have: number, plannedCount = 5) =>
  ({ id, topic, plannedCount, questions: Array.from({ length: have }, (_, index) => ({ id: `${id}-${index}` })) }) as unknown as PlannedRound;

describe("FillRoundsWithAi", () => {
  beforeEach(() => {
    fillRoundWithAi.mockReset().mockResolvedValue({ added: 5 });
    refresh.mockReset();
    requestReview.mockReset();
  });

  it("isn't offered while fewer than two rounds have room", () => {
    render(<FillRoundsWithAi nightId="n1" rounds={[round("r1", "Music", 0), round("r2", "Film", 5)]} />);
    expect(screen.queryByRole("button", { name: "Fill empty rounds with AI" })).not.toBeInTheDocument();
  });

  it("fills each round with room, then opens the review on everything", async () => {
    render(<FillRoundsWithAi nightId="n1" rounds={[round("r1", "Music", 0), round("r2", "Film", 5), round("r3", "Sport", 2)]} />);
    await userEvent.click(screen.getByRole("button", { name: "Fill empty rounds with AI" }));
    expect(fillRoundWithAi.mock.calls).toEqual([
      ["n1", "r1"],
      ["n1", "r3"],
    ]);
    expect(refresh).toHaveBeenCalled();
    expect(requestReview).toHaveBeenCalledWith(null);
  });

  it("names the rounds AI couldn't fill, and keeps going", async () => {
    fillRoundWithAi.mockResolvedValueOnce({ error: "No AI left today." });
    render(<FillRoundsWithAi nightId="n1" rounds={[round("r1", "Music", 0), round("r2", "Sport", 0)]} />);
    await userEvent.click(screen.getByRole("button", { name: "Fill empty rounds with AI" }));
    expect(fillRoundWithAi).toHaveBeenCalledTimes(2);
    expect(await screen.findByText("Music: No AI left today.")).toBeInTheDocument();
    expect(requestReview).toHaveBeenCalledWith(null);
  });

  it("warns when the allowance is low, and hides once it's used up", () => {
    const rounds = [round("r1", "Music", 0), round("r2", "Sport", 0)];
    const { rerender } = render(<FillRoundsWithAi nightId="n1" rounds={rounds} aiNote={{ text: "Enough for about 2 more rounds.", isUsedUp: false }} />);
    expect(screen.getByText("Enough for about 2 more rounds.")).toBeInTheDocument();
    rerender(<FillRoundsWithAi nightId="n1" rounds={rounds} aiNote={{ text: "Used up.", isUsedUp: true }} />);
    expect(screen.queryByRole("button", { name: "Fill empty rounds with AI" })).not.toBeInTheDocument();
  });
});
