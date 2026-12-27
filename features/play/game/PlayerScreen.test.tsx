import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerScreen } from "./PlayerScreen";

const submitAnswer = vi.fn<(questionId: string, value: unknown) => Promise<{ error?: string }>>();
const leaveGame = vi.fn<() => Promise<void>>();
const flagMark = vi.fn<(questionId: string, note: string) => Promise<{ error?: string }>>();
const submitCheckin = vi.fn<(choice: number) => Promise<{ error?: string }>>();
vi.mock("../actions", () => ({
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
  checkin: null,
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

  it("shows the team and only the question being asked, with no score and no tabs", async () => {
    mockState(view);
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();
    expect(screen.queryByText(/pts/)).not.toBeInTheDocument();
    expect(screen.getByText("Question 2 of 8")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Round question progress" })).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByRole("region", { name: "Question 2" })).toHaveTextContent("Who sang Unbwogable?");
    expect(screen.queryByRole("region", { name: "Question 1" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });

  it("shows the team code under Switching phones? during play and copies it", async () => {
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      mockState(view);
      render(<PlayerScreen />);
      await userEvent.click(await screen.findByRole("button", { name: "Switching phones?" }));
      await userEvent.click(await screen.findByRole("button", { name: "Copy team code" }));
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
      await userEvent.click(await screen.findByRole("button", { name: "Switching phones?" }));
      await userEvent.click(await screen.findByRole("button", { name: "Copy team code" }));
      expect(await screen.findByRole("alert")).toHaveTextContent("Select the code to copy it manually.");
      expect(screen.queryByText("Team code copied.")).not.toBeInTheDocument();
    } finally {
      if (clipboardDescriptor) Object.defineProperty(navigator, "clipboard", clipboardDescriptor);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
  });

  it("requires confirmation before locking a single-choice answer", async () => {
    mockState({ ...view, current: [view.current[0]] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    expect(submitAnswer).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "B. Nairobi" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("You can’t change it after.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lock it in" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q3", "Nairobi"));
    const card = screen.getByRole("region", { name: "Question 1" });
    expect(await within(card).findByText("Locked in!")).toBeInTheDocument();
    // One confirmation only.
    expect(within(card).queryByText("Saved")).not.toBeInTheDocument();
    expect(within(card).getByRole("list", { name: "Your answer" })).toHaveTextContent("B. Nairobi");
    expect(within(card).getByText("Waiting for the host…")).toBeInTheDocument();
  });

  it("shows the clock on the latest question and locks it when time's up", async () => {
    mockState({ ...view, secondsLeft: 0 });
    render(<PlayerScreen />);
    const latest = await screen.findByRole("region", { name: "Question 2" });
    expect(within(latest).getByRole("timer", { name: "Time's up" })).toBeInTheDocument();
    expect(within(latest).queryByLabelText("Answer to question 2")).not.toBeInTheDocument();
    expect(latest).toHaveTextContent("Time’s up. No answer this time.");
  });

  it("shows the server's error when an answer comes in too late", async () => {
    submitAnswer.mockResolvedValue({ error: "Time's up for this question." });
    mockState({ ...view, current: [view.current[0]], secondsLeft: 12 });
    render(<PlayerScreen />);
    expect(await screen.findByRole("timer", { name: "12 seconds left" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "A. Mombasa" }));
    await userEvent.click(screen.getByRole("button", { name: "Lock it in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Time's up for this question.");
  });

  it("doesn't offer a closed question to a team without a published result", async () => {
    mockState({ ...view, leaderboardShown: true });
    render(<PlayerScreen />);
    const closed = await screen.findByRole("region", { name: "Question closed" });
    expect(within(closed).getByText("Leaderboard on the big screen")).toHaveAttribute("role", "status");
    expect(closed).toHaveTextContent("No answer from your team this time.");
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
    // A chevron shows the round opens; the shared name lets the browser keep one round open at a time.
    expect(round.querySelector("summary svg")).toBeInTheDocument();
    expect(round).toHaveAttribute("name", "final-results-round");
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
    await userEvent.click(screen.getByRole("button", { name: "Lock it in" }));
    const card = screen.getByRole("region", { name: "Question 1" });
    expect(within(card).queryByRole("button", { name: "A. Mombasa" })).not.toBeInTheDocument();
    expect(card).toHaveTextContent(/Locked in!.*B\. Nairobi/);
    expect(submitAnswer).toHaveBeenCalledTimes(1);
  });

  it("shows a team's saved answer as locked in when the page loads", async () => {
    mockState({ ...view, current: [{ ...view.current[1], myAnswer: "Sauti Sol" }] });
    render(<PlayerScreen />);
    const card = await screen.findByRole("region", { name: "Question 2" });
    expect(within(card).queryByLabelText("Answer to question 2")).not.toBeInTheDocument();
    expect(card).toHaveTextContent(/Locked in!.*Sauti Sol/);
  });

  it("lets a team try again when locking in fails", async () => {
    submitAnswer.mockResolvedValueOnce({ error: "Your answer couldn’t be saved. Try again." }).mockResolvedValue({});
    mockState({ ...view, current: [view.current[0]] });
    render(<PlayerScreen />);
    await userEvent.click(await screen.findByRole("button", { name: "B. Nairobi" }));
    await userEvent.click(screen.getByRole("button", { name: "Lock it in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    expect(screen.getByRole("button", { name: "B. Nairobi" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "A. Mombasa" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Lock it in" }));
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole("region", { name: "Question 1" })).toHaveTextContent(/Locked in!.*B\. Nairobi/));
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
    await user.click(screen.getByRole("button", { name: "Lock it in" }));
    expect(await screen.findByText("Saving…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lock it in" })).toBeDisabled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(screen.getByRole("timer", { name: "Time's up" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "B. Nairobi" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Lock it in" })).toBeDisabled();

    await act(async () => resolveSave({}));
    await waitFor(() => expect(screen.getByRole("region", { name: "Question 1" })).toHaveTextContent(/Locked in!.*B\. Nairobi/));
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
      screen.getByRole("button", { name: "Lock it in" }),
    );
    await waitFor(() => expect(submitAnswer).toHaveBeenCalledWith("q3", ["Nairobi", "Nakuru"]));
  });

  it("shows the team's avatar, and flags a double-points question", async () => {
    mockState({ ...view, current: [{ ...view.current[0], isBonus: true }] });
    const { container } = render(<PlayerScreen />);
    expect(await screen.findByText("Double points!")).toBeInTheDocument();
    expect(container.querySelector("svg[data-avatar]")).toHaveAttribute("data-avatar", "Frog");
  });

  it("shows right or wrong as soon as the answer is shown, without the points or its place, and lets it flag the mark", async () => {
    const latest = view.current[1];
    mockState({ ...view, leaderboardShown: true, result: { questionId: latest.id, answered: true, points: 0, maxPoints: 1, answer: "Gidi Gidi Maji Maji", rank: 3, score: 5, teamCount: 8 } });
    render(<PlayerScreen />);
    // No drumroll on phones: that's the venue screen's moment.
    const result = await screen.findByRole("region", { name: "Your result" });
    expect(result).not.toHaveTextContent(/point/);
    expect(result).toHaveTextContent("Not this time");
    expect(result).toHaveTextContent("Correct answerGidi Gidi Maji Maji");
    expect(result).not.toHaveTextContent("Your answer");
    // Standings wait for the end of the round.
    expect(result).not.toHaveTextContent("3rd of 8");
    expect(screen.queryByLabelText("Answer to question 2")).not.toBeInTheDocument();
    await userEvent.click(within(result).getByRole("button", { name: "Flag this mark" }));
    await userEvent.type(screen.getByLabelText("What’s wrong with the mark?"), "Spelling of the band");
    await userEvent.click(screen.getByRole("button", { name: "Send flag" }));
    await waitFor(() => expect(flagMark).toHaveBeenCalledWith(latest.id, "Spelling of the band"));
    expect(await screen.findByText("Flag sent. The host will check it.")).toBeInTheDocument();
  });

  it("offers no flag on a right answer, so a team can't flag full marks by mistake", async () => {
    const latest = view.current[1];
    mockState({ ...view, leaderboardShown: true, result: { questionId: latest.id, answered: true, points: 1, maxPoints: 1, answer: "Gidi Gidi Maji Maji", rank: 3, score: 5, teamCount: 8 } });
    render(<PlayerScreen />);
    const result = await screen.findByRole("region", { name: "Your result" });
    expect(result).toHaveTextContent("Right!");
    expect(within(result).queryByRole("button", { name: "Flag this mark" })).not.toBeInTheDocument();
  });

  it("asks how it's going between rounds", async () => {
    mockState({ ...view, phase: "marking", current: [], checkin: { question: "Coffee count?", answers: ["0", "1", "2", "Lost count"] } });
    render(<PlayerScreen />);
    const checkin = await screen.findByRole("region", { name: "Check-in" });
    expect(within(checkin).getByRole("heading", { name: "Coffee count?" })).toBeInTheDocument();
    const answers = within(checkin).getAllByRole("button");
    expect(answers).toHaveLength(4);
    await userEvent.click(answers[1]);
    await waitFor(() => expect(submitCheckin).toHaveBeenCalledWith(1));
    expect(answers[1]).toHaveAttribute("aria-pressed", "true");
    // Locked in, like any answer: the other choices can't be picked now.
    expect(await within(checkin).findByText("Locked in!")).toBeInTheDocument();
    expect(within(checkin).getByText("Locked in: 1")).toBeInTheDocument();
    answers.forEach((answer) => expect(answer).toBeDisabled());
    await userEvent.click(answers[2]);
    expect(submitCheckin).toHaveBeenCalledTimes(1);
  });

  it("asks nothing between rounds when the night has no check-ins", async () => {
    mockState({ ...view, phase: "marking", current: [], checkin: null });
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "Round 2 marked" })).toBeInTheDocument();
    expect(screen.getByText("Scores coming up on the big screen")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Check-in" })).not.toBeInTheDocument();
  });

  it("shows the team's card with its code while waiting in the lobby", async () => {
    mockState({ ...view, phase: "lobby", current: [] });
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { level: 1, name: view.team.name })).toBeVisible();
    expect(screen.getByText("You’re in. Waiting for the host…")).toHaveAttribute("role", "status");
    await userEvent.click(screen.getByRole("button", { name: "Switching phones?" }));
    expect(screen.getByText("K 7 Q 2 M")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Keep screen awake/ })).not.toBeInTheDocument();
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

  it("locks an info slide's check-in once the team has picked", async () => {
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
          imageUrl: null,
          checkinOptions: ["Loving it", "Too hard"],
          number: null,
          myAnswer: "Loving it",
        },
      ],
    });
    render(<PlayerScreen />);
    expect(await screen.findByRole("button", { name: "Too hard" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Loving it" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Locked in. Thanks!")).toBeInTheDocument();
  });

  it("builds the wait for the winners after the last round", async () => {
    mockState({ ...view, phase: "final", current: [] });
    render(<PlayerScreen />);
    expect(await screen.findByRole("heading", { name: "That’s a wrap!" })).toBeInTheDocument();
    expect(screen.getByText("Winners on the big screen")).toBeInTheDocument();
  });

  it("shows the team's answer with its letter once a question closes", async () => {
    mockState({ ...view, leaderboardShown: true, current: [{ ...view.current[0], myAnswer: "Nairobi" }] });
    render(<PlayerScreen />);
    expect(await screen.findByRole("region", { name: "Question closed" })).toHaveTextContent("You said: B. Nairobi");
  });

  it("floods a right answer with its points and the team's answer beside the correct one", async () => {
    const latest = { ...view.current[0], myAnswer: "Nairobi" };
    mockState({ ...view, leaderboardShown: true, current: [latest], result: { questionId: latest.id, answered: true, points: 2, maxPoints: 2, answer: "Nairobi", rank: 1, score: 9, teamCount: 8 } });
    render(<PlayerScreen />);
    const result = await screen.findByRole("region", { name: "Your result" });
    expect(result).toHaveTextContent("Right!");
    expect(result).toHaveTextContent("+2 points");
    expect(result).toHaveTextContent("Your answerB. Nairobi");
    expect(result).not.toHaveTextContent("1st");
  });

  it("tiers the ended screen by place: the winners get the trophy line", async () => {
    mockState({ ...view, phase: "closed", current: [], result: { questionId: "q2", answered: true, points: 1, maxPoints: 1, answer: "Nairobi", rank: 1, score: 9, teamCount: 8 } });
    render(<PlayerScreen />);
    expect(await screen.findByText("Winners! The night is yours.")).toBeInTheDocument();
    expect(screen.getByText("1st")).toBeInTheDocument();
  });
});
