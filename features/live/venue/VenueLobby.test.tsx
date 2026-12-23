import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { VenueView } from "../venueView/venue";
import { VenueLobby } from "./VenueLobby";

const view: VenueView = {
  gameId: "g",
  phase: "lobby",
  title: "Friday trivia",
  venue: "Kilimani Taproom",
  pin: "482913",
  joinUrl: "https://example.com/join?pin=482913",
  joinAddress: "example.com/join",
  qrSvg: null,
  teams: [{ name: "Brainiacs", avatar: 0, colour: 0 }, { name: "Cheetahs", avatar: 1, colour: 1 }],
  maxTeams: null,
  playersPerTeam: null,
  round: null,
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

describe("VenueLobby", () => {
  it("counts teams without a limit", () => {
    render(<VenueLobby view={view} />);
    expect(screen.getByText("2 teams in")).toBeInTheDocument();
    expect(screen.getByText("Pick a team name. One phone per team")).toBeInTheDocument();
  });

  it("shows the team limit and players per team when the host set them", () => {
    render(<VenueLobby view={{ ...view, maxTeams: 12, playersPerTeam: 6 }} />);
    expect(screen.getByText("2 of 12 teams in")).toBeInTheDocument();
    expect(screen.getByText("Pick a team name. One phone per team, up to 6 players")).toBeInTheDocument();
  });
});
