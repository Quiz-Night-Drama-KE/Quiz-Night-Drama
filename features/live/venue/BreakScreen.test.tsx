import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RANKINGS_DELAY_MS } from "./Finale";
import { TALLY_MS } from "./FinalRankings";
import { DRUM_ROLL_MS } from "./PlaceReveal";
import { ScreenContent } from "./ScreenContent";
import type { VenueView } from "../venueView/venue";

const view: VenueView = {
  gameId: "g",
  phase: "final",
  title: "Friday trivia",
  venue: "Kilimani Taproom",
  pin: "482913",
  joinUrl: "",
  joinAddress: "",
  qrSvg: null,
  teams: [{ name: "Brainiacs", avatar: 0, colour: 0 }, { name: "Cheetahs", avatar: 1, colour: 1 }, { name: "Dolphins", avatar: 2, colour: 2 }],
  maxTeams: null,
  playersPerTeam: null,
  round: { number: 2, topic: "Music" },
  question: null,
  secondsLeft: null,
  questionSeconds: 30,
  roundResults: null,
  reveal: null,
  revealed: [],
  rankings: null,
  openDisputes: 0,
  fastest: [],
  checkin: null,
  resultsShown: false,
};

afterEach(() => vi.useRealTimers());

describe("the venue screen at the end of the night", () => {
  it("shows the break, not the standings", () => {
    render(<ScreenContent view={view} />);
    expect(screen.getByRole("heading", { name: "The break" })).toBeInTheDocument();
    expect(screen.getByText("Winners announced after the break")).toBeInTheDocument();
    expect(screen.getByText(/3 teams played tonight/)).toBeInTheDocument();
    // Every team that played, in the order they joined: names only, never a score or a place.
    expect(screen.getByText("Brainiacs")).toBeInTheDocument();
    expect(screen.queryByText(/points?\b|1st|2nd|3rd|runner-up/i)).not.toBeInTheDocument();
  });

  const third = { place: 3 as const, label: "2nd runner-up", teams: ["Dolphins"], score: 5 };
  const second = { place: 2 as const, label: "1st runner-up", teams: ["Cheetahs", "Dolphins"], score: 7 };
  const winner = { place: 1 as const, label: "Winner", teams: ["Brainiacs"], score: 12 };

  it("reveals a podium place after a drum roll, tied teams together", () => {
    vi.useFakeTimers();
    render(<ScreenContent view={{ ...view, reveal: second, revealed: [second] }} />);
    expect(screen.getByText("Drum roll…")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Cheetahs & Dolphins" })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(DRUM_ROLL_MS[2]));
    expect(screen.getByRole("heading", { name: "Cheetahs & Dolphins" })).toBeInTheDocument();
    expect(screen.getByText("1st runner-up")).toBeInTheDocument();
    expect(screen.getByText("7 points, tied")).toBeInTheDocument();
  });

  it("builds up longer for each place, the winner longest", () => {
    expect(DRUM_ROLL_MS[3]).toBeLessThan(DRUM_ROLL_MS[2]);
    expect(DRUM_ROLL_MS[2]).toBeLessThan(DRUM_ROLL_MS[1]);
    vi.useFakeTimers();
    render(<ScreenContent view={{ ...view, reveal: winner, revealed: [third, second, winner] }} />);
    // The 2nd runner-up's roll would be over by now; the winner's is still building.
    act(() => vi.advanceTimersByTime(DRUM_ROLL_MS[2]));
    expect(screen.getByText("Drum roll…")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Brainiacs" })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(DRUM_ROLL_MS[1] - DRUM_ROLL_MS[2]));
    expect(screen.getByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();
  });

  it("keeps earlier places on their podium steps while the next drum roll plays", () => {
    vi.useFakeTimers();
    render(<ScreenContent view={{ ...view, reveal: second, revealed: [third, second] }} />);
    expect(within(screen.getByTestId("podium-step-3")).getByText("Dolphins")).toBeInTheDocument();
    expect(within(screen.getByTestId("podium-step-2")).queryByText("Cheetahs & Dolphins")).not.toBeInTheDocument();
    expect(within(screen.getByTestId("podium-step-1")).queryByText(/\w{2,}/)).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(DRUM_ROLL_MS[2]));
    expect(within(screen.getByTestId("podium-step-2")).getByText("Cheetahs & Dolphins")).toBeInTheDocument();
    expect(within(screen.getByTestId("podium-step-3")).getByText("Dolphins")).toBeInTheDocument();
  });

  it("shows the final rankings after the winner, every round's score and the totals added up", () => {
    vi.useFakeTimers();
    const rankings = {
      rounds: [{ number: 0, topic: "Art" }, { number: 1, topic: "Music" }],
      rows: [
        { name: "Brainiacs", rank: 1, roundScores: [5, 7], total: 12 },
        { name: "Cheetahs", rank: 2, roundScores: [4, 3], total: 7 },
      ],
    };
    render(<ScreenContent view={{ ...view, phase: "closed", reveal: winner, revealed: [third, second, winner], rankings }} />);
    act(() => vi.advanceTimersByTime(DRUM_ROLL_MS[1]));
    expect(screen.getByRole("heading", { name: "Brainiacs" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Final rankings" })).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(RANKINGS_DELAY_MS));
    expect(screen.getByRole("heading", { name: "Final rankings" })).toBeInTheDocument();
    for (const name of ["R1", "R2", "Total"]) expect(screen.getByRole("columnheader", { name })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(TALLY_MS));
    const row = screen.getByRole("row", { name: /Cheetahs/ });
    // The total cell holds the counted-up number and, for screen readers, the final one: both 7 once the tally ends.
    expect(within(row).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["2", "4", "3", "77"]);
  });

  it("shows the round's results after marking, once the host reveals them", () => {
    render(
      <ScreenContent
        view={{
          ...view,
          phase: "marking",
          resultsShown: true,
          roundResults: { roundNumber: 2, topic: "Music", questionCount: 1, isFinalRound: true, rows: [{ teamId: "a", name: "Brainiacs", rank: 1, results: ["correct"], roundScore: 1, total: null }] },
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Last round marked" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Brainiacs" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Total" })).not.toBeInTheDocument();
  });

  it("shows the check-in on its own after a round, with no scores until the host reveals them", () => {
    render(
      <ScreenContent
        view={{
          ...view,
          phase: "marking",
          round: { number: 0, topic: "Art" },
          checkin: { question: "Be honest: how did that last round go?", answers: [{ text: "We ate", count: 1 }] },
          roundResults: { roundNumber: 0, topic: "Art", questionCount: 1, isFinalRound: false, rows: [{ teamId: "a", name: "Brainiacs", rank: 1, results: ["correct"], roundScore: 1, total: 1 }] },
        }}
      />,
    );
    expect(screen.getByRole("region", { name: "Check-in" })).toBeInTheDocument();
    expect(screen.queryByText("Brainiacs")).not.toBeInTheDocument();
  });
});

describe("the drum roll's line", () => {
  it("keeps a space between its words", () => {
    render(<ScreenContent view={{ ...view, reveal: { place: 1, label: "Winner", teams: ["Brainiacs"], score: 9 }, revealed: [] } as never} />);
    expect(screen.getAllByText((_, element) => element?.tagName === "P" && /And the winner is/.test(element.textContent ?? "")).length).toBeGreaterThan(0);
  });
});
