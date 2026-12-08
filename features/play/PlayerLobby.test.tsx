import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerLobby } from "./PlayerLobby";

const view = { title: "Friday trivia", score: 0, marked: [], result: null, team: { name: "Cats", code: "XDXDA", avatar: 2, colour: 2 } } as unknown as PlayerView;

describe("PlayerLobby", () => {
  it("shows the team's card, the wait for the host and the leave control", () => {
    render(<PlayerLobby view={view} leaveGame={<button type="button">Leave game</button>} />);
    expect(screen.getByRole("heading", { level: 1, name: "Cats" })).toBeVisible();
    expect(screen.getByText("Friday trivia")).toBeVisible();
    expect(screen.getByText("You’re in. Waiting for the host…")).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Leave game" })).toBeVisible();
  });

  it("shows the team code letter by letter, with Copy", () => {
    render(<PlayerLobby view={view} leaveGame={null} />);
    expect(screen.getByText("X D X D A")).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy" })).toBeVisible();
  });

  it("leaves out the code section when the team has none", () => {
    render(<PlayerLobby view={{ ...view, team: { ...view.team, code: null } } as unknown as PlayerView} leaveGame={null} />);
    expect(screen.queryByText("Team code")).not.toBeInTheDocument();
  });
});
