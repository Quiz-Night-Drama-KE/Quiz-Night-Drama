import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlayerLobby } from "./PlayerLobby";

const wakeLock = (overrides = {}) => ({ supported: true, enabled: false, active: false, error: "", setKeepAwake: vi.fn(), ...overrides });

describe("PlayerLobby", () => {
  it("says the team is in and is waiting for the host", () => {
    render(<PlayerLobby wakeLock={wakeLock()} leaveGame={null} />);
    expect(screen.getByRole("heading", { name: "You’re in" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Waiting for the host to start…");
  });

  it("offers Keep screen awake and shows whether it's on", async () => {
    const lock = wakeLock();
    const { rerender } = render(<PlayerLobby wakeLock={lock} leaveGame={null} />);
    const toggle = screen.getByRole("button", { name: "Keep screen awake" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveTextContent("Off");
    await userEvent.click(toggle);
    expect(lock.setKeepAwake).toHaveBeenCalledWith(true, expect.anything());

    rerender(<PlayerLobby wakeLock={wakeLock({ enabled: true, active: true })} leaveGame={null} />);
    expect(screen.getByRole("button", { name: "Keep screen awake" })).toHaveTextContent("On");
  });

  it("leaves out Keep screen awake on phones that can't do it", () => {
    render(<PlayerLobby wakeLock={wakeLock({ supported: false })} leaveGame={null} />);
    expect(screen.queryByRole("button", { name: "Keep screen awake" })).not.toBeInTheDocument();
  });
});
