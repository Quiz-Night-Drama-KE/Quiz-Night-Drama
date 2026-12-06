import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerHeader } from "./PlayerHeader";

vi.mock("./useScreenWakeLock", () => ({ useScreenWakeLock: () => ({ supported: false, enabled: false, active: false, error: "", setKeepAwake: vi.fn() }) }));

const view = { title: "Friday trivia", score: 3, team: { name: "Brainiacs", code: "K7Q2M", avatar: 4, colour: 1 } } as unknown as PlayerView;

describe("PlayerHeader", () => {
  it("shows the team code under the team name without opening any menu", () => {
    render(<PlayerHeader view={view} isSoundOn={false} toggleSound={vi.fn()} />);
    expect(screen.getAllByText("K7Q2M")[0]).toBeVisible();
    expect(screen.getByText(/Team code/)).toBeVisible();
  });

  it("shows no code line when the team has none", () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, code: null } } as unknown as PlayerView} isSoundOn={false} toggleSound={vi.fn()} />);
    expect(screen.queryByText(/Team code/)).not.toBeInTheDocument();
  });

  it("lets a long team name wrap to two lines instead of cutting it to a few letters on small phones", () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, name: "The Extremely Long Team Name Of Champions" } } as unknown as PlayerView} isSoundOn={false} toggleSound={vi.fn()} />);
    const name = screen.getByRole("heading", { name: "The Extremely Long Team Name Of Champions" });
    expect(name).toHaveClass("line-clamp-2", "break-words");
    expect(name).not.toHaveClass("truncate");
  });
});
