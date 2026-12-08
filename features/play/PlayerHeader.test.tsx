import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerHeader } from "./PlayerHeader";

const noWakeLock = { supported: false, enabled: false, active: false, error: "", setKeepAwake: vi.fn() };

const view = { title: "Friday trivia", score: 3, marked: [{ number: 1 }], result: null, team: { name: "Brainiacs", code: "K7Q2M", avatar: 4, colour: 1 } } as unknown as PlayerView;

describe("PlayerHeader", () => {
  it("keeps the team code in Phone options only, so the header is just the team", async () => {
    render(<PlayerHeader view={view} wakeLock={noWakeLock} />);
    expect(screen.queryByText(/Team code/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("Phone options"));
    expect(screen.getByText("K7Q2M")).toBeVisible();
    expect(screen.getByText("Switching phones? Enter the game PIN, then this team code.")).toBeVisible();
  });

  it("shows no team code section when the team has none", async () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, code: null } } as unknown as PlayerView} wakeLock={noWakeLock} />);
    await userEvent.click(screen.getByLabelText("Phone options"));
    expect(screen.queryByText(/Switching phones/)).not.toBeInTheDocument();
  });

  it("hides the score until the first marks, because 0 pts says nothing", () => {
    const { rerender } = render(<PlayerHeader view={{ ...view, score: 0, marked: [], result: null } as unknown as PlayerView} wakeLock={noWakeLock} />);
    expect(screen.queryByText(/pts/)).not.toBeInTheDocument();
    rerender(<PlayerHeader view={view} wakeLock={noWakeLock} />);
    expect(screen.getByText("3 pts")).toBeVisible();
  });

  it("has no sound control: quiz nights are too loud for a chime", () => {
    render(<PlayerHeader view={view} wakeLock={noWakeLock} />);
    expect(screen.queryByRole("button", { name: /sound/i })).not.toBeInTheDocument();
  });

  it("lets a long team name wrap to two lines instead of cutting it to a few letters on small phones", () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, name: "The Extremely Long Team Name Of Champions" } } as unknown as PlayerView} wakeLock={noWakeLock} />);
    const name = screen.getByRole("heading", { name: "The Extremely Long Team Name Of Champions" });
    expect(name).toHaveClass("line-clamp-2", "break-words");
    expect(name).not.toHaveClass("truncate");
  });

  it("closes Phone options on a tap outside them, or Escape", async () => {
    render(
      <>
        <PlayerHeader view={view} wakeLock={noWakeLock} />
        <p>Elsewhere</p>
      </>,
    );
    const options = screen.getByText("Phone options", { selector: "p" }).closest("details")!;
    await userEvent.click(screen.getByLabelText("Phone options"));
    expect(options.open).toBe(true);
    fireEvent.pointerDown(screen.getByText("Phone options", { selector: "p" }));
    expect(options.open).toBe(true);
    fireEvent.pointerDown(screen.getByText("Elsewhere"));
    expect(options.open).toBe(false);

    await userEvent.click(screen.getByLabelText("Phone options"));
    expect(options.open).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(options.open).toBe(false);
  });
});
