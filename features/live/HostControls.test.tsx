import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HostControls } from "./HostControls";
import type { HostGame } from "./queries";

const actions = {
  advance: vi.fn(),
  setMark: vi.fn(),
  closeGame: vi.fn(),
  settleDispute: vi.fn(),
  abandonGame: vi.fn(),
  newPin: vi.fn(),
  removeTeam: vi.fn(),
};
vi.mock("./actions", () => ({
  advance: (...args: unknown[]) => actions.advance(...args),
  setMark: (...args: unknown[]) => actions.setMark(...args),
  closeGame: (...args: unknown[]) => actions.closeGame(...args),
  settleDispute: (...args: unknown[]) => actions.settleDispute(...args),
  abandonGame: (...args: unknown[]) => actions.abandonGame(...args),
  newPin: (...args: unknown[]) => actions.newPin(...args),
  removeTeam: (...args: unknown[]) => actions.removeTeam(...args),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("./useGameEvents", () => ({ useGameEvents: () => () => {} }));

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
  title: "Friday trivia",
  maxTeams: null,
  playersPerTeam: null,
  venue: "Kilimani Taproom",
  rounds: [{ number: 0, topic: "Geography", questions: [capital, river] }],
  teams: [],
  answers: [],
  disputes: [],
  standings: [],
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

  it("shows the host's team limits in the lobby", () => {
    render(<HostControls game={{ ...base, teams, maxTeams: 12, playersPerTeam: 6 }} joinUrl="" />);
    expect(screen.getByRole("heading", { name: "Teams (2 of 12)" })).toBeInTheDocument();
    expect(screen.getByText("Teams of up to 6 players.")).toBeInTheDocument();
  });

  it("shows the current question with its answer and how many teams answered", async () => {
    const game: HostGame = { ...base, phase: "question", shown: 1, teams, answers: [{ teamId: "a", questionId: "q1", payload: { value: "Nairobi" }, autoCorrect: null, override: null, isCloseMatch: false }] };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getByRole("heading", { name: "Question 1 of 2" })).toBeInTheDocument();
    expect(screen.getByText("Nairobi")).toBeInTheDocument();
    expect(screen.getByText("1 of 2 teams have answered.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next question" }));
    await waitFor(() => expect(actions.advance).toHaveBeenCalledWith("g", "revealNext"));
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
    await userEvent.click(screen.getByRole("button", { name: "Finish quiz" }));
    await waitFor(() => expect(actions.advance).toHaveBeenCalledWith("g", "finish"));
  });

  it("locks the final scores until every flag is settled", async () => {
    const game: HostGame = {
      ...base,
      phase: "final",
      markedRounds: 1,
      teams,
      disputes: [{ id: "d1", teamId: "b", questionId: "q2", note: "Tana is longest in Kenya", status: "open", reply: "" }],
      standings: [{ teamId: "a", name: "Brainiacs", score: 2, rank: 1 }],
    };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getByText("Settle 1 flagged mark to unlock the final scores.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Announce winners and close the night" })).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Reply to Cheetahs (optional)"), "Fair point");
    await userEvent.click(screen.getByRole("button", { name: "Award the point" }));
    await waitFor(() => expect(actions.settleDispute).toHaveBeenCalledWith("d1", "awarded", "Fair point", false));
  });

  it("tallies an info slide's check-in", () => {
    const slide = { id: "s1", round: 0, position: 0, question: { type: "info" as const, text: "How's it going?", body: "", checkin: { on: true, options: ["Loving it", "Too hard"] } } };
    const game: HostGame = {
      ...base,
      phase: "question",
      shown: 1,
      teams,
      rounds: [{ number: 0, topic: "Geography", questions: [slide, { ...capital, position: 1 }] }],
      answers: [
        { teamId: "a", questionId: "s1", payload: { value: "Loving it" }, autoCorrect: null, override: null, isCloseMatch: false },
        { teamId: "b", questionId: "s1", payload: { value: "Loving it" }, autoCorrect: null, override: null, isCloseMatch: false },
      ],
    };
    render(<HostControls game={game} joinUrl="" />);
    expect(screen.getByText("Check-in: 2 of 2 teams answered. Not scored.")).toBeInTheDocument();
    expect(screen.getByText("Loving it").nextSibling).toHaveTextContent("2");
    expect(screen.getByText("Too hard").nextSibling).toHaveTextContent("0");
  });
});
