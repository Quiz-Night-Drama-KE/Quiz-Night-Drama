import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerScreen } from "./PlayerScreen";

const submitAnswer = vi.fn<(questionId: string, value: unknown) => Promise<{ error?: string }>>();
const leaveGame = vi.fn<() => Promise<void>>();
const flagMark = vi.fn<(questionId: string, note: string) => Promise<{ error?: string }>>();
vi.mock("./actions", () => ({
  submitAnswer: (questionId: string, value: unknown) => submitAnswer(questionId, value),
  flagMark: (questionId: string, note: string) => flagMark(questionId, note),
  leaveGame: () => leaveGame(),
}));
vi.mock("@/features/live/useGameEvents", () => ({ useGameEvents: () => () => {} }));

const view: PlayerView = {
  gameId: "g",
  title: "Friday trivia",
  venue: "Kilimani Taproom",
  phase: "question",
  secondsLeft: null,
  questionSeconds: 30,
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
        { id: "q1", number: 1, text: "Longest river?", myAnswer: "Nile", isCorrect: false, points: 0, maxPoints: 1, correctAnswer: "Tana", dispute: null },
        { id: "q2", number: 2, text: "Capital?", myAnswer: "Nairobi", isCorrect: true, points: 1, maxPoints: 1, correctAnswer: "Nairobi", dispute: null },
      ],
    },
  ],
};

function stateFor(state: PlayerView | "ended" | "not_joined") {
  return typeof state === "string" ? { status: state } : { status: "playing", view: state };
}

function mockState(state: PlayerView | "ended" | "not_joined") {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => stateFor(state) }));
}

describe("PlayerScreen", () => {
  beforeEach(() => {
    submitAnswer.mockReset().mockResolvedValue({});
    flagMark.mockReset().mockResolvedValue({});
    leaveGame.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("shows the team, score and open questions", async () => {
    mockState(view);
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();
    expect(screen.getByText("1 pts")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Question 1" })).toHaveTextContent("Capital of Kenya?");
  });

  it("saves a tapped option on the question being asked", async () => {
    mockState({ ...view, current: [view.current[0]] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q3", "Nairobi"));
    expect(await within(screen.getByRole("region", { name: "Question 1" })).findByText("Saved")).toBeInTheDocument();
  });

  it("locks earlier questions with their saved answer and only takes answers on the latest", async () => {
    mockState({ ...view, current: [{ ...view.current[0], myAnswer: "Nairobi" }, view.current[1]] });
    render(<PlayerScreen />);
    const earlier = await screen.findByRole("region", { name: "Question 1" });
    expect(within(earlier).queryByRole("button", { name: "A. Mombasa" })).not.toBeInTheDocument();
    expect(earlier).toHaveTextContent("Locked in. Your answer: Nairobi");

    await userEvent.type(screen.getByLabelText("Answer to question 2"), "Gidi Gidi Maji Maji{Enter}");
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q4", "Gidi Gidi Maji Maji"));
  });

  it("shows the clock on the latest question and locks it when time's up", async () => {
    mockState({ ...view, secondsLeft: 0 });
    render(<PlayerScreen />);
    const latest = await screen.findByRole("region", { name: "Question 2" });
    expect(within(latest).getByRole("timer", { name: "Time's up" })).toBeInTheDocument();
    expect(within(latest).queryByLabelText("Answer to question 2")).not.toBeInTheDocument();
    expect(latest).toHaveTextContent("Time’s up. Your answer: No answer");
  });

  it("shows the server's error when an answer comes in too late", async () => {
    submitAnswer.mockResolvedValue({ error: "Time's up for this question." });
    mockState({ ...view, current: [view.current[0]], secondsLeft: 12 });
    render(<PlayerScreen />);
    expect(await screen.findByRole("timer", { name: "12 seconds left" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "A. Mombasa" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Time's up for this question.");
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
    mockState("ended");
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "This game has ended" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join another game" })).toHaveAttribute("href", "/join");
  });

  it("tells a phone that hasn't joined to join, not that the game ended", async () => {
    mockState("not_joined");
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "Join a game" })).toBeInTheDocument();
    expect(screen.queryByText("This game has ended")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join a game" })).toHaveAttribute("href", "/join");
  });

  it("offers a retry when the first load fails, then shows the game", async () => {
    const fetchState = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValue({ ok: true, json: async () => stateFor(view) });
    vi.stubGlobal("fetch", fetchState);
    render(<PlayerScreen />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Can’t reach the game");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();
  });

  it("treats a server error like a failed load", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({ error: "unavailable" }) }));
    render(<PlayerScreen />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Can’t reach the game");
  });

  it("keeps the questions on screen and shows a banner while offline, then reloads when back online", async () => {
    const fetchState = vi.fn().mockResolvedValue({ ok: true, json: async () => stateFor(view) });
    vi.stubGlobal("fetch", fetchState);
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();

    window.dispatchEvent(new Event("offline"));
    expect(await screen.findByText("You’re offline. Reconnecting…")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Question 1" })).toBeInTheDocument();

    const callsBefore = fetchState.mock.calls.length;
    window.dispatchEvent(new Event("online"));
    await waitFor(() => expect(fetchState.mock.calls.length).toBeGreaterThan(callsBefore));
    await waitFor(() => expect(screen.queryByText("You’re offline. Reconnecting…")).not.toBeInTheDocument());
  });

  it("locks the answer in on the first tap: no changing it, even with time left", async () => {
    mockState({ ...view, current: [view.current[0]], secondsLeft: 20 });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    const card = screen.getByRole("region", { name: "Question 1" });
    expect(within(card).queryByRole("button", { name: "A. Mombasa" })).not.toBeInTheDocument();
    expect(card).toHaveTextContent("Locked in. Your answer: Nairobi");
    expect(submitAnswer).toHaveBeenCalledTimes(1);
  });

  it("shows a team's saved answer as locked in when the page loads", async () => {
    mockState({ ...view, current: [{ ...view.current[1], myAnswer: "Sauti Sol" }] });
    render(<PlayerScreen />);
    const card = await screen.findByRole("region", { name: "Question 2" });
    expect(within(card).queryByLabelText("Answer to question 2")).not.toBeInTheDocument();
    expect(card).toHaveTextContent("Locked in. Your answer: Sauti Sol");
  });

  it("lets a team try again when locking in fails", async () => {
    submitAnswer.mockResolvedValue({ error: "Your answer couldn’t be saved. Try again." });
    mockState({ ...view, current: [view.current[0]] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    expect(screen.getByRole("button", { name: "A. Mombasa" })).toBeInTheDocument();
  });

  it("ticks several options on a pick-all question, then locks them in together", async () => {
    const checkbox = { ...view.current[0], type: "checkbox" as const, text: "Which are Kenyan cities?" };
    mockState({ ...view, current: [checkbox] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "D. Nakuru" }));
    await userEvent.click(screen.getByRole("button", { name: "B. Nairobi" }));
    expect(submitAnswer).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Lock in answer" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q3", ["Nairobi", "Nakuru"]));
  });

  it("offers no Leave game once questions have started", async () => {
    mockState(view);
    render(<PlayerScreen />);
    await screen.findByRole("tab", { name: "This round" });
    expect(screen.queryByRole("button", { name: "Leave game" })).not.toBeInTheDocument();
  });

  it("asks before leaving the game, while still in the lobby", async () => {
    mockState({ ...view, phase: "lobby", current: [] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "Leave game" }));
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("Leave this game?");
    expect(leaveGame).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Leave game" }));
    await waitFor(() => expect(leaveGame).toHaveBeenCalled());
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
