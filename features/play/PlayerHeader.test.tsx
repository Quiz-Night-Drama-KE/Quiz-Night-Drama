import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerHeader } from "./PlayerHeader";

const view = { title: "Friday trivia", score: 3, marked: [{ number: 1 }], result: null, team: { name: "Brainiacs", code: "K7Q2M", avatar: 4, colour: 1 } } as unknown as PlayerView;

describe("PlayerHeader", () => {
  it("shows the team code with Copy right on screen, with no settings menu", () => {
    render(<PlayerHeader view={view} />);
    expect(screen.getByText("K7Q2M")).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy team code" })).toBeVisible();
    expect(screen.queryByLabelText("Phone options")).not.toBeInTheDocument();
  });

  it("shows no team code when the team has none", () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, code: null } } as unknown as PlayerView} />);
    expect(screen.queryByText(/Team code/)).not.toBeInTheDocument();
  });

  it("hides the score until the first marks, because 0 pts says nothing", () => {
    const { rerender } = render(<PlayerHeader view={{ ...view, score: 0, marked: [], result: null } as unknown as PlayerView} />);
    expect(screen.queryByText(/pts/)).not.toBeInTheDocument();
    rerender(<PlayerHeader view={view} />);
    expect(screen.getByText("3 pts")).toBeVisible();
  });

  it("lets a long team name wrap to two lines instead of cutting it to a few letters on small phones", () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, name: "The Extremely Long Team Name Of Champions" } } as unknown as PlayerView} />);
    const name = screen.getByRole("heading", { name: "The Extremely Long Team Name Of Champions" });
    expect(name).toHaveClass("line-clamp-2", "break-words");
    expect(name).not.toHaveClass("truncate");
  });

  it("has no sound control: quiz nights are too loud for a chime", () => {
    render(<PlayerHeader view={view} />);
    expect(screen.queryByRole("button", { name: /sound/i })).not.toBeInTheDocument();
  });
});
