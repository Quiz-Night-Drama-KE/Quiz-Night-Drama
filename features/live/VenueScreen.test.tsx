import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VenueScreen } from "./VenueScreen";

const engine = vi.hoisted(() => ({
  unlock: vi.fn(async () => true),
  isRunning: vi.fn(() => true),
  play: vi.fn(),
  startLobbyTune: vi.fn(),
  stopLobbyTune: vi.fn(),
  dispose: vi.fn(),
}));
vi.mock("./venueSound", () => ({ createVenueSound: () => engine }));
vi.mock("./useGameEvents", () => ({ useGameEvents: () => undefined }));
vi.mock("./ScreenContent", () => ({ ScreenContent: () => null }));

describe("VenueScreen sound toggle", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => null })));
  });

  it("starts as Sound on, and a tap unlocks sound and flips to Sound off", async () => {
    render(<VenueScreen />);
    const toggle = screen.getByRole("button", { name: "Sound on" });
    expect(engine.unlock).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(toggle);
    });
    expect(engine.unlock).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Sound off" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lights down" })).toBeInTheDocument();
  });

  it("shows off after a reload even if sound was remembered on, until a tap unlocks it", async () => {
    localStorage.setItem("tn-venue-sound", "1");
    render(<VenueScreen />);
    expect(screen.getByRole("button", { name: "Sound on" })).toBeInTheDocument();
    await act(async () => {
      fireEvent.pointerDown(window);
    });
    expect(screen.getByRole("button", { name: "Sound off" })).toBeInTheDocument();
  });
});
