import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { PlayerView } from "@/lib/live/playerView";
import { PlayerHeader } from "./PlayerHeader";

const view = { title: "Friday trivia", score: 3, marked: [{ number: 1 }], result: null, team: { name: "Brainiacs", code: "K7Q2M", avatar: 4, colour: 1 } } as unknown as PlayerView;

describe("PlayerHeader", () => {
  it("keeps the team code folded under Switching phones?, with Copy once opened and no settings menu", async () => {
    render(<PlayerHeader view={view} />);
    expect(screen.queryByText("K7Q2M")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Switching phones?" }));
    expect(screen.getByText("K7Q2M")).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy team code" })).toBeVisible();
    expect(screen.queryByLabelText("Phone options")).not.toBeInTheDocument();
  });

  it("still copies on a page without the Clipboard API, such as a phone testing over http", async () => {
    const clipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
    try {
      render(<PlayerHeader view={view} />);
      await userEvent.click(screen.getByRole("button", { name: "Switching phones?" }));
      await userEvent.click(screen.getByRole("button", { name: "Copy team code" }));
      expect(execCommand).toHaveBeenCalledWith("copy");
      expect(await screen.findByText("Team code copied.")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    } finally {
      if (clipboard) Object.defineProperty(navigator, "clipboard", clipboard);
      else Reflect.deleteProperty(navigator, "clipboard");
      Reflect.deleteProperty(document, "execCommand");
    }
  });

  it("shows no team code when the team has none", () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, code: null } } as unknown as PlayerView} />);
    expect(screen.queryByRole("button", { name: "Switching phones?" })).not.toBeInTheDocument();
  });

  it("never shows the score mid-game, so the round results stay a surprise", () => {
    render(<PlayerHeader view={view} />);
    expect(screen.queryByText(/pts|points/)).not.toBeInTheDocument();
  });

  it("lets a long team name wrap to two lines instead of cutting it to a few letters on small phones", () => {
    render(<PlayerHeader view={{ ...view, team: { ...view.team, name: "The Extremely Long Team Name Of Champions" } } as unknown as PlayerView} />);
    const name = screen.getByRole("heading", { name: "The Extremely Long Team Name Of Champions" });
    expect(name).toHaveClass("line-clamp-2", "wrap-break-word");
    expect(name).not.toHaveClass("truncate");
  });

  it("has no sound control: quiz nights are too loud for a chime", () => {
    render(<PlayerHeader view={view} />);
    expect(screen.queryByRole("button", { name: /sound/i })).not.toBeInTheDocument();
  });
});
