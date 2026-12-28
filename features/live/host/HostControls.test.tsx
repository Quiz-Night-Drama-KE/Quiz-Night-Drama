import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HostControls } from "./HostControls";
import type { HostGame } from "../queries";

const actions = {
  advance: vi.fn(),
  setMark: vi.fn(),
  closeGame: vi.fn(),
  settleDispute: vi.fn(),
  abandonGame: vi.fn(),
  newPin: vi.fn(),
  removeTeam: vi.fn(),
  revealPlace: vi.fn(),
  showLeaderboard: vi.fn(),
  showRoundResults: vi.fn(),
  getTeamCode: vi.fn(),
  newTeamCode: vi.fn(),
};
vi.mock("../actions", () => ({
  advance: (...args: unknown[]) => actions.advance(...args),
  setMark: (...args: unknown[]) => actions.setMark(...args),
  closeGame: (...args: unknown[]) => actions.closeGame(...args),
  settleDispute: (...args: unknown[]) => actions.settleDispute(...args),
  abandonGame: (...args: unknown[]) => actions.abandonGame(...args),
  newPin: (...args: unknown[]) => actions.newPin(...args),
  removeTeam: (...args: unknown[]) => actions.removeTeam(...args),
  revealPlace: (...args: unknown[]) => actions.revealPlace(...args),
  showLeaderboard: (...args: unknown[]) => actions.showLeaderboard(...args),
  showRoundResults: (...args: unknown[]) => actions.showRoundResults(...args),
  getTeamCode: (...args: unknown[]) => actions.getTeamCode(...args),
  newTeamCode: (...args: unknown[]) => actions.newTeamCode(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("../useGameEvents", () => ({ useGameEvents: () => () => {} }));

const capital = { id: "q1", round: 0, position: 0, question: { type: "typeanswer" as const, text: "Capital of Kenya?", answer: "Nairobi", alts: [] } };
const river = { id: "q2", round: 0, position: 1, question: { type: "button" as const, text: "Longest river?", options: ["Tana", "Nile", "Athi", "Congo"], answer: "Tana" } };
const base: HostGame = {
  id: "g",
  nightId: "n",
  pin: "482913",
  phase: "lobby",
  currentRound: 0,
  shown: 0,
  markedRounds: 0,
  revealStep: null,
  questionSeconds: 30,
  secondsLeft: null,
  title: "Friday trivia",
  maxTeams: null,
  playersPerTeam: null,
  venue: "Kilimani Taproom",
  rounds: [{ number: 0, topic: "Geography", questions: [capital, river] }],
  teams: [],
  answers: [],
  disputes: [],
  standings: [],
  roundResults: [],
  leaderboardShown: false,
  leaderboard: [],
  checkinCounts: [0, 0, 0, 0],
};
const teams = [
  { id: "a", name: "Brainiacs" },
  { id: "b", name: "Cheetahs" },
];

describe("HostControls", () => {
  beforeEach(() => Object.values(actions).forEach((action) => action.mockReset().mockResolvedValue({})));

  it("shows the PIN and waits for a team before starting", async () => {
    const { rerender } = render(<HostControls game={base} joinUrl="http://localhost:3000/join?pin=482913" />);
    expect(screen.getAllByText("482 913").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Start round 1" })).toBeDisabled();

    rerender(<HostControls game={{ ...base, teams }} joinUrl="" />);
    await userEvent.click(screen.getByRole("button", { name: "Start round 1" }));
    await waitFor(() => expect(actions.advance).toHaveBeenCalledWith("g", "startRound"));
  });

  it("fits the lobby on a phone: long team names wrap, and the code button keeps its name without its text", () => {
    const longName = "The Incredible Know-It-Owls XI";
    render(<HostControls game={{ ...base, teams: [{ id: "a", name: longName }] }} joinUrl="" />);
    expect(screen.getByRole("region", { name: "Lobby" })).toHaveClass("grid-cols-[minmax(0,1fr)]");
    expect(screen.getByText(longName).closest("ul")).toHaveClass("grid-cols-[minmax(0,1fr)]");
    expect(screen.getByText("Team code")).toHaveClass("max-[480px]:sr-only");
    expect(screen.getByRole("button", { name: `Team code for ${longName}` })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open the venue screen on the TV/ })).toHaveClass("whitespace-normal");
  });

  it("shows the host's team limits in the lobby", async () => {
    render(<HostControls game={{ ...base, teams, maxTeams: 12, playersPerTeam: 6 }} joinUrl="" />);
    expect(screen.getByRole("heading", { name: "Teams (2 of 12)" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "How the game works" }));
    expect(await screen.findByText("One phone per team, teams of up to 6 players.")).toBeInTheDocument();
  });

  it("shows the current question with its answer and how many teams answered", async () => {
    const game: HostGame = {
      ...base,
      phase: "question",
      shown: 1,
      teams,
      answers: [
        { teamId: "a", questionId: "q1", payload: { value: "Nairobi" }, autoCorrect: null, override: null, isCloseMatch: false, answerMs: 1200 },
        { teamId: "b", questionId: "q1", payload: { value: "Nairobi" }, autoCorrect: null, override: null, isCloseMatch: false, answerMs: 800 },
      ],
    };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getByText("Nairobi")).toBeInTheDocument();
    expect(screen.getByText("Every team has answered.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Teams still to answer" })).not.toBeInTheDocument();
    expect(screen.getByText("Round 1 of 1: Geography, question 1 of 2")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reveal the answer" }));
    await waitFor(() => expect(actions.showLeaderboard).toHaveBeenCalledWith("g"));
  });

  it("names the teams still to answer while the clock runs", () => {
    const answers = [{ teamId: "a", questionId: "q1", payload: { value: "Nairobi" }, autoCorrect: null, override: null, isCloseMatch: false, answerMs: 900 }];
    render(<HostControls game={{ ...base, phase: "question", shown: 1, teams, secondsLeft: 12, answers }} joinUrl="" />);
    expect(screen.getByText("1 of 2 teams have answered.")).toBeInTheDocument();
    const waiting = within(screen.getByRole("list", { name: "Teams still to answer" })).getAllByRole("listitem");
    expect(waiting.map((item) => item.textContent)).toEqual(["Cheetahs"]);
  });

  it("plays a music question's saved clip, or tells the host to play the song themselves", () => {
    const song = { type: "music" as const, text: "Name the song", start: 83, duration: 8, song: { answer: "Unbwogable", alts: [] } };
    const withSong = (question: typeof song & { videoId?: string }): HostGame => ({
      ...base,
      phase: "question",
      shown: 1,
      teams,
      secondsLeft: 12,
      rounds: [{ number: 0, topic: "Music", questions: [{ id: "m1", round: 0, position: 0, question }] }],
    });
    const { unmount } = render(<HostControls game={withSong(song)} joinUrl="" />);
    expect(screen.getByText("Play the song now")).toBeInTheDocument();
    expect(screen.queryByTitle("Music clip")).not.toBeInTheDocument();
    unmount();
    render(<HostControls game={withSong({ ...song, videoId: "dQw4w9WgXcQ" })} joinUrl="" />);
    expect(screen.getByRole("button", { name: "Play clip" })).toBeInTheDocument();
    expect(screen.queryByText("Play the song now")).not.toBeInTheDocument();
  });

  it("waits for the clock before the answer, and offers no End round mid-round", () => {
    render(<HostControls game={{ ...base, phase: "question", shown: 1, teams, secondsLeft: 12 }} joinUrl="" />);
    expect(screen.getByRole("button", { name: "Reveal the answer in 12s" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Next question/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /End round/ })).not.toBeInTheDocument();
  });

  it("lets the host show the answer early once every team has answered", async () => {
    const answers = teams.map((team) => ({
      teamId: team.id,
      questionId: "q1",
      payload: { value: "Nairobi" },
      autoCorrect: null,
      override: null,
      isCloseMatch: false,
    }));
    render(<HostControls game={{ ...base, phase: "question", shown: 1, teams, answers, secondsLeft: 12 }} joinUrl="" />);
    const button = screen.getByRole("button", { name: "Reveal the answer now" });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    await waitFor(() => expect(actions.showLeaderboard).toHaveBeenCalledWith("g"));
  });

  it("moves to the next question once the answer is on screen", async () => {
    render(<HostControls game={{ ...base, phase: "question", shown: 1, teams, secondsLeft: 12, leaderboardShown: true }} joinUrl="" />);
    expect(screen.getByText("Question 1, with its answer")).toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "+15s" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next question" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Next question" }));
    await waitFor(() => expect(actions.advance).toHaveBeenCalledWith("g", "revealNext"));
  });

  it("offers End round after the last question's answer, once the drumroll is over", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<HostControls game={{ ...base, phase: "question", shown: 2, teams, secondsLeft: 5 }} joinUrl="" />);
      expect(screen.getByRole("button", { name: "Reveal the answer in 5s" })).toBeDisabled();
      rerender(<HostControls game={{ ...base, phase: "question", shown: 2, teams, secondsLeft: 0, leaderboardShown: true }} joinUrl="" />);
      expect(screen.getByRole("button", { name: "Revealing the answer…" })).toBeDisabled();
      act(() => vi.advanceTimersByTime(3000));
      expect(screen.getByRole("button", { name: "End round and mark" })).toBeEnabled();
      expect(screen.queryByRole("button", { name: /Next question/ })).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("never reveals the answer by itself when the clock runs out: the host chooses the moment", async () => {
    const { rerender } = render(<HostControls game={{ ...base, phase: "question", shown: 1, teams, secondsLeft: 3 }} joinUrl="" />);
    rerender(<HostControls game={{ ...base, phase: "question", shown: 1, teams, secondsLeft: 0 }} joinUrl="" />);
    expect(screen.getByText("Question 1: time’s up, answer hidden")).toBeInTheDocument();
    expect(actions.showLeaderboard).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Reveal the answer" }));
    await waitFor(() => expect(actions.showLeaderboard).toHaveBeenCalledWith("g"));
  });

  it("lets the host change a mark while marking", async () => {
    const game: HostGame = {
      ...base,
      phase: "marking",
      shown: 2,
      markedRounds: 1,
      teams,
      answers: [{ teamId: "a", questionId: "q1", payload: { value: "Nairobbi" }, autoCorrect: true, override: null, isCloseMatch: true }],
    };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getAllByText("close match")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Brainiacs: marked right. Change it." }));
    await waitFor(() => expect(actions.setMark).toHaveBeenCalledWith("g", "a", "q1", false));
    expect(screen.queryByRole("button", { name: "Start the break" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reveal the round results" }));
    await waitFor(() => expect(actions.showRoundResults).toHaveBeenCalledWith("g"));
  });

  it("moves on once the round's results are on the venue screen", async () => {
    render(<HostControls game={{ ...base, phase: "marking", shown: 2, markedRounds: 1, teams, leaderboardShown: true }} joinUrl="" />);
    await userEvent.click(screen.getByRole("button", { name: "Start the break" }));
    await waitFor(() => expect(actions.advance).toHaveBeenCalledWith("g", "finish"));
  });

  it("locks the final scores until every flag is settled", async () => {
    const game: HostGame = {
      ...base,
      phase: "final",
      markedRounds: 1,
      teams,
      disputes: [{ id: "d1", teamId: "b", questionId: "q2", note: "Tana is longest in Kenya", status: "open", reply: "" }],
      standings: [{ teamId: "a", name: "Brainiacs", score: 2, timeMs: 0, rank: 1 }],
    };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getByText("Settle 1 flagged mark below to unlock the final scores.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reveal winner" })).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Reply to Cheetahs (optional)"), "Fair point");
    await userEvent.click(screen.getByRole("button", { name: "Award mark" }));
    await waitFor(() => expect(actions.settleDispute).toHaveBeenCalledWith("d1", "awarded", "Fair point", false));
  });

  it("slides a settled flag out of view instead of offering it again", async () => {
    actions.settleDispute.mockResolvedValue({});
    const game: HostGame = {
      ...base,
      phase: "final",
      markedRounds: 1,
      teams,
      disputes: [{ id: "d1", teamId: "b", questionId: "q2", note: "Tana is longest in Kenya", status: "open", reply: "" }],
      standings: [{ teamId: "a", name: "Brainiacs", score: 2, timeMs: 0, rank: 1 }],
    };
    const { rerender } = render(<HostControls game={game} joinUrl="" />);
    await userEvent.click(screen.getByRole("button", { name: "Deny mark" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Award mark" })).toBeDisabled());
    rerender(<HostControls game={{ ...game, disputes: [{ ...game.disputes[0], status: "kept" }] }} joinUrl="" />);
    expect(screen.queryByText("Tana is longest in Kenya")).not.toBeInTheDocument();
    expect(screen.queryByText("Flagged marks")).not.toBeInTheDocument();
  });

  it("folds flagged marks into one quiet line mid-game, to settle at the break", async () => {
    const game: HostGame = {
      ...base,
      phase: "marking",
      markedRounds: 1,
      teams,
      disputes: [{ id: "d1", teamId: "b", questionId: "q2", note: "Tana is longest in Kenya", status: "open", reply: "" }],
    };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getByText("1 flagged mark")).toBeVisible();
    expect(screen.getByText(/to review at the break/)).toBeVisible();
    expect(screen.getByLabelText("Reply to Cheetahs (optional)")).not.toBeVisible();
    await userEvent.click(screen.getByText("Review now"));
    expect(screen.getByLabelText("Reply to Cheetahs (optional)")).toBeVisible();
  });

  it("starts the lobby with the two-step checklist, venue screen first", () => {
    render(<HostControls game={base} joinUrl="" />);
    const steps = within(screen.getByRole("list", { name: "Get the room ready" })).getAllByRole("listitem");
    expect(steps[0]).toHaveTextContent("Step 1: Open the venue screen on the TV");
    expect(within(steps[0]).getByRole("link", { name: /Open the venue screen/ })).toHaveAttribute("href", "/screen");
    expect(steps[1]).toHaveTextContent("Step 2: Teams scan the QR code or enter the PIN");
  });

  it("only ends without saving once the host types to confirm", async () => {
    render(<HostControls game={base} joinUrl="" />);
    await userEvent.click(screen.getByRole("button", { name: "End without saving" }));
    const confirm = screen.getByRole("button", { name: "End quiz" });
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/to confirm/), "end quiz");
    await userEvent.click(confirm);
    await waitFor(() => expect(actions.abandonGame).toHaveBeenCalledWith("g"));
  });

  it("shows End without saving as a link, not a one-item menu, and ends nothing until confirmed", async () => {
    render(<HostControls game={base} joinUrl="" />);
    expect(screen.queryByRole("button", { name: "Game options" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "End without saving" }));
    expect(await screen.findByRole("button", { name: "End quiz" })).toBeDisabled();
    expect(actions.abandonGame).not.toHaveBeenCalled();
  });

  it("shows the round's rankings first, with its questions and marks folded away, and no check-in for the host", async () => {
    const game: HostGame = {
      ...base,
      phase: "marking",
      shown: 2,
      markedRounds: 1,
      teams,
      checkinCounts: [1, 0, 0, 0],
      roundResults: [
        {
          roundNumber: 0,
          topic: "Geography",
          questionCount: 2,
          isFinalRound: true,
          rows: [{ teamId: "a", name: "Brainiacs", rank: 1, results: ["correct", "none"], roundScore: 1, total: null }],
        },
      ],
    };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getByRole("button", { name: "Questions and marks (2)" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("The check-in poll: 1 of 2 teams answered")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Check-in" })).not.toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(within(table).queryByRole("columnheader", { name: "Total" })).not.toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: "Brainiacs" })).toBeInTheDocument();
  });

  it("leaves the check-in count out when the night has no check-ins", () => {
    render(<HostControls game={{ ...base, phase: "marking", shown: 2, markedRounds: 1, teams, checkins: [null] }} joinUrl="" />);
    expect(screen.getByText("No scores yet")).toBeInTheDocument();
    expect(screen.queryByText(/check-in poll/)).not.toBeInTheDocument();
  });

  it("shows a team's code only when the host asks, and makes a new one after confirming", async () => {
    actions.getTeamCode.mockResolvedValue({ code: "K7Q2M" });
    actions.newTeamCode.mockResolvedValue({ code: "ZX3PQ" });
    render(<HostControls game={{ ...base, phase: "question", shown: 1, teams, secondsLeft: 12 }} joinUrl="" />);
    expect(screen.queryByText("K7Q2M")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Teams \(2\)/ }));
    await userEvent.click(screen.getByRole("button", { name: "Team code for Cheetahs" }));
    expect(await screen.findByText("K7Q2M")).toBeInTheDocument();
    expect(actions.getTeamCode).toHaveBeenCalledWith("b");
    await userEvent.click(screen.getByRole("button", { name: "New code" }));
    expect(actions.newTeamCode).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Make a new code" }));
    expect(await screen.findByText("ZX3PQ")).toBeInTheDocument();
    expect(actions.newTeamCode).toHaveBeenCalledWith("b");
  });

  it("copies the join link from the icon beside the PIN", async () => {
    const user = userEvent.setup();
    render(<HostControls game={base} joinUrl="https://example.test/join" />);
    await user.click(screen.getByRole("button", { name: "Copy join link" }));
    expect(await navigator.clipboard.readText()).toBe("https://example.test/join");
    expect(await screen.findByRole("button", { name: "Join link copied" })).toBeInTheDocument();
  });

  it("ends without saving from a destructive button at the foot of the page", () => {
    render(<HostControls game={base} joinUrl="" />);
    expect(screen.getByRole("button", { name: "End without saving" }).className).toContain("text-danger");
  });

  it("has no venue screen preview: the venue screen opens in its own tab", () => {
    render(<HostControls game={base} joinUrl="" />);
    expect(screen.queryByRole("button", { name: "Venue screen preview" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Open the venue screen/ })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Open the venue screen/ })).toHaveAttribute("target", "_blank");
  });

  describe("the break", () => {
    const final: HostGame = {
      ...base,
      phase: "final",
      markedRounds: 1,
      teams: [...teams, { id: "c", name: "Dolphins" }, { id: "d", name: "Eagles" }],
      standings: [
        { teamId: "a", name: "Brainiacs", score: 5, timeMs: 0, rank: 1 },
        { teamId: "b", name: "Cheetahs", score: 4, timeMs: 0, rank: 2 },
        { teamId: "c", name: "Dolphins", score: 4, timeMs: 0, rank: 2 },
        { teamId: "d", name: "Eagles", score: 2, timeMs: 0, rank: 4 },
      ],
    };

    it("downloads the results as a CSV named after the night", async () => {
      const createObjectURL = vi.fn(() => "blob:x");
      Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
      const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe("Friday trivia results.csv");
      });
      render(<HostControls game={final} joinUrl="" />);
      await userEvent.click(screen.getByRole("button", { name: "Final standings" }));
      await userEvent.click(screen.getByRole("button", { name: "Download results (CSV)" }));
      expect(createObjectURL).toHaveBeenCalledOnce();
      expect(click).toHaveBeenCalledOnce();
      click.mockRestore();
    });

    it("shows the host the podium, tied teams together, and reveals from the bottom up", async () => {
      render(<HostControls game={final} joinUrl="" />);
      const podium = within(screen.getByRole("list", { name: "Podium" })).getAllByRole("listitem");
      expect(podium.map((card) => card.textContent)).toEqual([
        expect.stringContaining("2nd runner-upEagles"),
        expect.stringContaining("1st runner-upCheetahs & Dolphins"),
        expect.stringContaining("WinnerBrainiacs"),
      ]);
      expect(screen.queryByRole("button", { name: "Reveal 1st runner-up" })).not.toBeInTheDocument();
      expect(screen.getByText("0 of 3 revealed, ending with the winner.")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Reveal 2nd runner-up" }));
      await waitFor(() => expect(actions.revealPlace).toHaveBeenCalledWith("g", 3));
      expect(screen.queryByRole("button", { name: "End the quiz" })).not.toBeInTheDocument();
    });

    it("warns that revealing the winner ends the quiz", async () => {
      render(<HostControls game={{ ...final, revealStep: 2 }} joinUrl="" />);
      expect(screen.getByText("Revealing the winner ends the quiz and saves the results.")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Reveal winner" }));
      await waitFor(() => expect(actions.revealPlace).toHaveBeenCalledWith("g", 1));
    });

    it("keeps the podium up once the quiz is over, with the results a tap away", () => {
      render(<HostControls game={{ ...final, phase: "closed", revealStep: 1 }} joinUrl="" />);
      expect(screen.getByRole("heading", { name: "The quiz is over" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "See tonight’s results" })).toHaveAttribute("href", `/nights/${final.nightId}`);
      expect(screen.queryByRole("button", { name: "End without saving" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /^Reveal/ })).not.toBeInTheDocument();
    });

    it("offers to save the results again when the winner is out but saving failed", async () => {
      actions.closeGame.mockResolvedValueOnce({ error: "The results couldn’t be saved. Try again." }).mockResolvedValueOnce({});
      render(<HostControls game={{ ...final, revealStep: 1 }} joinUrl="" />);
      expect(screen.getByText("Tonight’s results aren’t saved yet")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Save the results" }));
      await waitFor(() => expect(actions.closeGame).toHaveBeenCalledWith("g"));
      expect(await screen.findByText("The results couldn’t be saved. Try again.")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Save the results" }));
      await waitFor(() => expect(actions.closeGame).toHaveBeenCalledTimes(2));
    });

    it("moves on to the next place once one is on screen", async () => {
      render(<HostControls game={{ ...final, revealStep: 3 }} joinUrl="" />);
      expect(screen.getByText("On the venue screen")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Reveal 2nd runner-up" })).not.toBeInTheDocument();
      expect(screen.getByText("1 of 3 revealed, ending with the winner.")).toBeInTheDocument();
      await userEvent.click(screen.getByRole("button", { name: "Reveal 1st runner-up" }));
      await waitFor(() => expect(actions.revealPlace).toHaveBeenCalledWith("g", 2));
    });
  });
});
