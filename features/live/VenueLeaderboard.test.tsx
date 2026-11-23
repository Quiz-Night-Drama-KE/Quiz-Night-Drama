import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FastestTeams } from "./FastestTeams";
import { VenueLeaderboard } from "./VenueLeaderboard";

describe("VenueLeaderboard", () => {
  it("lists teams with place, movement, points and the time gap on level points", () => {
    render(
      <VenueLeaderboard
        roundLabel="Round 1 – Geography"
        rows={[
          { name: "Titans", avatar: 0, colour: 0, rank: 1, score: 5, move: 1, behindMs: null },
          { name: "Eagles", avatar: 1, colour: 1, rank: 2, score: 5, move: -1, behindMs: 3100 },
        ]}
      />,
    );
    const [first, second] = within(screen.getByRole("list", { name: "Leaderboard" })).getAllByRole("listitem");
    expect(first).toHaveTextContent("1Titans1 up5 pts");
    expect(second).toHaveTextContent("2Eagles+3.1s slower on the same points1 down5 pts");
    expect(screen.getByText("Level on points? The faster team on the answers they got right goes ahead.")).toBeInTheDocument();
  });
});

describe("FastestTeams", () => {
  it("shows the first teams to lock in with their time and score, but not whether they're right", () => {
    render(<FastestTeams teams={[{ name: "Titans", avatar: 0, colour: 0, answerMs: 2400, score: 3 }]} />);
    expect(screen.getByRole("region", { name: "Fastest to answer" })).toHaveTextContent("1st: Titans2.4s, 3 pts");
  });

  it("shows nothing before anyone answers", () => {
    const { container } = render(<FastestTeams teams={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
