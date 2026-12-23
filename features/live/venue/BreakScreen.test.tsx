import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DRUM_ROLL_MS } from "./BreakScreen";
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

  it("reveals a podium place after a drum roll, tied teams together", () => {
    vi.useFakeTimers();
    render(<ScreenContent view={{ ...view, reveal: { place: 2, label: "1st runner-up", teams: ["Cheetahs", "Dolphins"], score: 7 } }} />);
    expect(screen.getByText("Drum roll…")).toBeInTheDocument();
    expect(screen.queryByText("Cheetahs & Dolphins")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(DRUM_ROLL_MS));
    expect(screen.getByRole("heading", { name: "Cheetahs & Dolphins" })).toBeInTheDocument();
    expect(screen.getByText("1st runner-up")).toBeInTheDocument();
    expect(screen.getByText("7 points, tied")).toBeInTheDocument();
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
