import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerScreen } from "./PlayerScreen";

const submitAnswer = vi.fn<(questionId: string, value: unknown) => Promise<{ error?: string }>>();
const leaveGame = vi.fn<() => Promise<void>>();
const flagMark = vi.fn<(questionId: string, note: string) => Promise<{ error?: string }>>();
const submitCheckin = vi.fn<(choice: number) => Promise<{ error?: string }>>();
vi.mock("./actions", () => ({
  submitAnswer: (questionId: string, value: unknown) => submitAnswer(questionId, value),
  flagMark: (questionId: string, note: string) => flagMark(questionId, note),
  leaveGame: () => leaveGame(),
  submitCheckin: (choice: number) => submitCheckin(choice),
}));
vi.mock("@/features/live/useGameEvents", () => ({ useGameEvents: () => () => {} }));

const view: PlayerView = {
  gameId: "g",
  title: "Friday trivia",
  venue: "Kilimani Taproom",
  phase: "question",
  secondsLeft: null,
  questionSeconds: 30,
  team: { id: "t", name: "Brainiacs", avatar: 4, colour: 1, code: "K7Q2M" },
  result: null,
  leaderboardShown: false,
  checkinChoice: null,
  score: 1,
  round: { number: 1, topic: "Geography", questionCount: 8 },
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
  if (typeof state === "string") return { status: state };
  return state.phase === "closed" ? { status: "ended", view: state } : { status: "playing", view: state };
}

function mockState(state: PlayerView | "ended" | "not_joined") {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => stateFor(state) }));
}

function createWakeLockSentinel(): WakeLockSentinel {
  const target = new EventTarget();
  return Object.assign(target, {
    released: false,
    type: "screen" as const,
    onrelease: null as WakeLockSentinel["onrelease"],
    release: vi.fn(async () => {
      target.dispatchEvent(new Event("release"));
    }),
  });
}

describe("PlayerScreen", () => {
  beforeEach(() => {
    submitAnswer.mockReset().mockResolvedValue({});
    flagMark.mockReset().mockResolvedValue({});
    submitCheckin.mockReset().mockResolvedValue({});
    leaveGame.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows the team, score and only the question being asked, with no tabs", async () => {
    mockState(view);
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();
    expect(screen.getByText("1 pts")).toBeInTheDocument();
    expect(screen.getByText("Question 2 of 8")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Round question progress" })).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByRole("region", { name: "Question 2" })).toHaveTextContent("Who sang Unbwogable?");
    expect(screen.queryByRole("region", { name: "Question 1" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });

  it("keeps the team code in phone options and copies it", async () => {
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      mockState(view);
      render(<PlayerScreen />);
      expect(screen.queryByRole("button", { name: "Copy code" })).not.toBeInTheDocument();
      await userEvent.click(await screen.findByLabelText("Phone options"));
      await userEvent.click(screen.getByRole("button", { name: "Copy code" }));
      expect(writeText).toHaveBeenCalledWith("K7Q2M");
      expect(await screen.findByText("Team code copied.")).toBeInTheDocument();
    } finally {
      if (clipboardDescriptor) Object.defineProperty(navigator, "clipboard", clipboardDescriptor);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("explains how to copy the team code manually when clipboard access fails", async () => {
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const writeText = vi.fn().mockRejectedValue(new Error("Clipboard permission denied"));
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      mockState(view);
      render(<PlayerScreen />);
      await userEvent.click(await screen.findByLabelText("Phone options"));
      await userEvent.click(screen.getByRole("button", { name: "Copy code" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Select the code to copy it manually.");
      expect(screen.queryByText("Team code copied.")).not.toBeInTheDocument();
    } finally {
      if (clipboardDescriptor) Object.defineProperty(navigator, "clipboard", clipboardDescriptor);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("offers a keep-awake option when supported and reports when the browser denies it", async () => {
    const wakeLockDescriptor = Object.getOwnPropertyDescriptor(navigator, "wakeLock");
    const request = vi.fn().mockRejectedValue(new Error("Not permitted"));
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
    try {
      mockState(view);
      render(<PlayerScreen />);
      await userEvent.click(await screen.findByLabelText("Phone options"));
      await userEvent.click(screen.getByRole("button", { name: "Keep screen awake" }));
      expect(request).toHaveBeenCalledWith("screen");
      expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t keep the screen awake.");
    } finally {
      if (wakeLockDescriptor) Object.defineProperty(navigator, "wakeLock", wakeLockDescriptor);
      else Reflect.deleteProperty(navigator, "wakeLock");
    }
  });

  it("reacquires the screen wake lock when visible and releases it when disabled", async () => {
    const wakeLockDescriptor = Object.getOwnPropertyDescriptor(navigator, "wakeLock");
    const visibilityDescriptor = Object.getOwnPropertyDescriptor(document, "visibilityState");
    let visibilityState: DocumentVisibilityState = "visible";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => visibilityState,
    });
    const first = createWakeLockSentinel();
    const second = createWakeLockSentinel();
    const request = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
    try {
      mockState(view);
      render(<PlayerScreen />);
      await userEvent.click(await screen.findByLabelText("Phone options"));
      const keepAwake = screen.getByRole("button", { name: "Keep screen awake" });
      await userEvent.click(keepAwake);
      await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
      expect(keepAwake).toHaveTextContent("On");

      visibilityState = "hidden";
      act(() => first.dispatchEvent(new Event("release")));
      visibilityState = "visible";
      act(() => document.dispatchEvent(new Event("visibilitychange")));
      await waitFor(() => expect(request).toHaveBeenCalledTimes(2));

      await userEvent.click(keepAwake);
      await waitFor(() => expect(second.release).toHaveBeenCalledTimes(1));
    } finally {
      if (wakeLockDescriptor) Object.defineProperty(navigator, "wakeLock", wakeLockDescriptor);
      else Reflect.deleteProperty(navigator, "wakeLock");
      if (visibilityDescriptor) Object.defineProperty(document, "visibilityState", visibilityDescriptor);
      else Reflect.deleteProperty(document, "visibilityState");
    }
  });

  it("requires confirmation before locking a single-choice answer", async () => {
    mockState({ ...view, current: [view.current[0]] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    expect(submitAnswer).not.toHaveBeenCalled();
    expect(screen.getByText("Selected: B. Nairobi")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lock in answer" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q3", "Nairobi"));
    expect(await within(screen.getByRole("region", { name: "Question 1" })).findByText("Saved")).toBeInTheDocument();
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
    await userEvent.click(screen.getByRole("button", { name: "Lock in answer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Time's up for this question.");
  });

  it("doesn't offer a closed question to a team without a published result", async () => {
    mockState({ ...view, leaderboardShown: true });
    render(<PlayerScreen />);
    expect(await screen.findByText(/This question is closed\./)).toHaveAttribute("role", "status");
    expect(screen.queryByRole("region", { name: "Question 2" })).not.toBeInTheDocument();
  });

  it("says when the game has ended", async () => {
    mockState("ended");
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "This game has ended" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Join another game" })).toHaveAttribute("href", "/join");
  });

  it("shows a team's final answers and correct answers by round after the game ends", async () => {
    mockState({ ...view, phase: "closed", current: [] });
    render(<PlayerScreen />);

    expect(await screen.findByRole("heading", { name: "Final results" })).toBeInTheDocument();
    expect(screen.getByText("Round 1: Music")).toBeInTheDocument();

    const round = screen.getByText("Round 1: Music").closest("details")!;
    await userEvent.click(screen.getByText("Round 1: Music"));
    const riverQuestion = within(round).getByText("Longest river?").closest("li")!;
    expect(within(riverQuestion).getByText("Your answer")).toBeVisible();
    expect(within(riverQuestion).getByText("Nile")).toBeVisible();
    expect(within(riverQuestion).getByText("Correct answer")).toBeVisible();
    expect(within(riverQuestion).getByText("Tana")).toBeVisible();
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
    expect(screen.getByRole("region", { name: "Question 2" })).toBeInTheDocument();

    const callsBefore = fetchState.mock.calls.length;
    window.dispatchEvent(new Event("online"));
    await waitFor(() => expect(fetchState.mock.calls.length).toBeGreaterThan(callsBefore));
    await waitFor(() => expect(screen.queryByText("You’re offline. Reconnecting…")).not.toBeInTheDocument());
  });

  it("locks the answer after confirmation and prevents changing it, even with time left", async () => {
    mockState({ ...view, current: [view.current[0]], secondsLeft: 20 });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    await userEvent.click(screen.getByRole("button", { name: "Lock in answer" }));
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
    submitAnswer.mockResolvedValueOnce({ error: "Your answer couldn’t be saved. Try again." }).mockResolvedValue({});
    mockState({ ...view, current: [view.current[0]] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    await userEvent.click(screen.getByRole("button", { name: "Lock in answer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    expect(screen.getByText("Selected: B. Nairobi")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "A. Mombasa" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lock in answer" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole("region", { name: "Question 1" })).toHaveTextContent("Locked in. Your answer: Nairobi"));
  });

  it("keeps a pending answer visible and disabled if the timer expires before saving completes", async () => {
    let resolveSave!: (result: { error?: string }) => void;
    submitAnswer.mockImplementation(() => new Promise((resolve) => { resolveSave = resolve; }));
    // Fake timers that still follow real time, so the page can load before the clock is pushed on.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mockState({ ...view, current: [view.current[0]], secondsLeft: 1 });
    const { unmount } = render(<PlayerScreen />);

    await user.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    await user.click(screen.getByRole("button", { name: "Lock in answer" }));
    expect(await screen.findByText("Saving…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lock in answer" })).toBeDisabled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(screen.getByRole("timer", { name: "Time's up" })).toBeInTheDocument();
    expect(screen.getByText("Selected: B. Nairobi")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lock in answer" })).toBeDisabled();

    await act(async () => resolveSave({}));
    await waitFor(() => expect(screen.getByRole("region", { name: "Question 1" })).toHaveTextContent("Locked in. Your answer: Nairobi"));
    unmount();
    vi.useRealTimers();
  });

  it("ticks several options on a pick-all question, then locks them in together", async () => {
    const checkbox = { ...view.current[0], type: "checkbox" as const, text: "Which are Kenyan cities?" };
    mockState({ ...view, current: [checkbox] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "D. Nakuru" }));
    await userEvent.click(screen.getByRole("button", { name: "B. Nairobi" }));
    expect(submitAnswer).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Submit answer" }),
    );
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q3", ["Nairobi", "Nakuru"]));
  });

  it("shows the team's avatar, and flags a double-points question", async () => {
    mockState({ ...view, current: [{ ...view.current[0], isBonus: true }] });
    const { container } = render(<PlayerScreen />);
    expect(await screen.findByText("Double points!")).toBeInTheDocument();
    expect(container.querySelector("svg[data-avatar]")).toHaveAttribute("data-avatar", "Frog");
  });

  it("shows the team's result after the leaderboard, and lets it flag the mark", async () => {
    const latest = view.current[1];
    mockState({ ...view, result: { questionId: latest.id, answered: true, points: 0, maxPoints: 1, answer: "Gidi Gidi Maji Maji", rank: 3, score: 5, teamCount: 8 } });
    render(<PlayerScreen />);
    const result = await screen.findByRole("region", { name: "Your result" });
    expect(result).toHaveTextContent("Not this time");
    expect(result).toHaveTextContent("Answer: Gidi Gidi Maji Maji");
    expect(result).toHaveTextContent("You’re 3rd of 8 with 5 points");
    expect(screen.queryByLabelText("Answer to question 2")).not.toBeInTheDocument();
    await userEvent.click(within(result).getByRole("button", { name: "Flag this mark" }));
    await userEvent.type(screen.getByLabelText("What’s wrong with the mark?"), "Spelling of the band");
    await userEvent.click(screen.getByRole("button", { name: "Send flag" }));
    await waitFor(() => expect(flagMark).toHaveBeenCalledWith(latest.id, "Spelling of the band"));
    expect(await screen.findByText("Flag sent. The host will check it.")).toBeInTheDocument();
  });

  it("asks how it's going between rounds", async () => {
    mockState({ ...view, phase: "marking", current: [] });
    render(<PlayerScreen />);
    const checkin = await screen.findByRole("region", { name: "Check-in" });
    const answers = within(checkin).getAllByRole("button");
    expect(answers).toHaveLength(4);
    await userEvent.click(answers[1]);
    await waitFor(() => expect(submitCheckin).toHaveBeenCalledWith(1));
    expect(answers[1]).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the team code for switching phones in Phone options", async () => {
    mockState(view);
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByLabelText("Phone options"));
    expect(screen.getByText("Switching phones? Enter the game PIN, then this team code.")).toBeVisible();
  });

  it("offers no Leave game once questions have started", async () => {
    mockState(view);
    render(<PlayerScreen />);
    await screen.findByRole("region", { name: "Question 2" });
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
