import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerScreen } from "./PlayerScreen";

const submitAnswer = vi.fn<(questionId: string, value: unknown) => Promise<{ error?: string }>>();
const flagMark = vi.fn<(questionId: string, note: string) => Promise<{ error?: string }>>();
vi.mock("./actions", () => ({
  submitAnswer: (questionId: string, value: unknown) => submitAnswer(questionId, value),
  flagMark: (questionId: string, note: string) => flagMark(questionId, note),
  leaveGame: vi.fn(),
}));
vi.mock("@/features/live/useGameEvents", () => ({ useGameEvents: () => () => {} }));

const view: PlayerView = {
  gameId: "g",
  title: "Friday trivia",
  venue: "Kilimani Taproom",
  phase: "question",
  team: { id: "t", name: "Brainiacs" },
  score: 1,
  round: { number: 1, topic: "Geography" },
  current: [
    { id: "q3", type: "button", text: "Capital of Kenya?", body: null, options: ["Mombasa", "Nairobi", "Kisumu", "Nakuru"], items: null, unit: null, number: 1, myAnswer: null },
    { id: "q4", type: "typeanswer", text: "Who sang Unbwogable?", body: null, options: null, items: null, unit: null, number: 2, myAnswer: null },
  ],
  marked: [
    {
      number: 0,
      topic: "Music",
      score: 1,
      total: 2,
      questions: [
        { id: "q1", number: 1, text: "Longest river?", myAnswer: "Nile", isCorrect: false, correctAnswer: "Tana", dispute: null },
        { id: "q2", number: 2, text: "Capital?", myAnswer: "Nairobi", isCorrect: true, correctAnswer: "Nairobi", dispute: null },
      ],
    },
  ],
};

function mockState(state: PlayerView | null) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => state }));
}

describe("PlayerScreen", () => {
  beforeEach(() => {
    submitAnswer.mockReset().mockResolvedValue({});
    flagMark.mockReset().mockResolvedValue({});
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows the team, score and open questions", async () => {
    mockState(view);
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();
    expect(screen.getByText("1 pts")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Question 1" })).toHaveTextContent("Capital of Kenya?");
  });

  it("saves a tapped option and a typed answer", async () => {
    mockState(view);
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q3", "Nairobi"));
    expect(await within(screen.getByRole("region", { name: "Question 1" })).findByText("Saved")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Answer to question 2"), "Gidi Gidi Maji Maji{Enter}");
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q4", "Gidi Gidi Maji Maji"));
  });

  it("shows a closed question's error", async () => {
    submitAnswer.mockResolvedValue({ error: "Answers for this question are closed." });
    mockState(view);
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "A. Mombasa" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Answers for this question are closed.");
  });

  it("lists marked rounds and flags a wrong mark", async () => {
    mockState(view);
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("tab", { name: "Past rounds (1)" }));
    expect(screen.getByText("Answer: Tana")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Flag this mark" }));
    await userEvent.type(screen.getByLabelText("What’s wrong with the mark?"), "Tana is longest in Kenya");
    await userEvent.click(screen.getByRole("button", { name: "Send flag" }));
    await waitFor(() => expect(flagMark).toHaveBeenCalledWith("q1", "Tana is longest in Kenya"));
  });

  it("says when the game has ended", async () => {
    mockState(null);
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "This game has ended" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join a game" })).toHaveAttribute("href", "/join");
  });

  it("shows an info slide's check-in and saves the team's choice", async () => {
    mockState({
      ...view,
      current: [
        {
          id: "s1",
          type: "info",
          text: "How's it going?",
          body: null,
          options: null,
          items: null,
          unit: null,
          imageUrl: "https://example.supabase.co/storage/v1/object/public/slide-images/a.jpg",
          checkinOptions: ["Loving it", "Too hard"],
          number: null,
          myAnswer: null,
        },
      ],
    });
    const { container } = render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "Loving it" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("s1", "Loving it"));
    expect(container.querySelector("img")).toHaveAttribute("src", "https://example.supabase.co/storage/v1/object/public/slide-images/a.jpg");
  });
});
