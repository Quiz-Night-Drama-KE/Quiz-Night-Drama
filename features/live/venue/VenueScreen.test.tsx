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
vi.mock("../sound/venueSound", () => ({ createVenueSound: () => engine }));
vi.mock("../useGameEvents", () => ({ useGameEvents: () => undefined }));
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
    // Lights down (the dark theme) is switched off for now.
    expect(screen.queryByRole("button", { name: "Lights down" })).not.toBeInTheDocument();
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

describe("VenueScreen header", () => {
  it("doesn't repeat the venue when the night's title already names it", async () => {
    const view = { title: "Ballpoint, Fri 27 Nov 2026", venue: "Ballpoint", phase: "question", pin: "123456", joinAddress: "x/join", teams: [], secondsLeft: null, question: null };
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => view })));
    render(<VenueScreen />);
    expect(await screen.findByText("Ballpoint, Fri 27 Nov 2026")).toBeInTheDocument();
    expect(screen.queryByText(/Ballpoint, Fri 27 Nov 2026, Ballpoint/)).not.toBeInTheDocument();
  });
});

describe("VenueScreen ticket", () => {
  it("shows the client's white logo on the ink header around the ticket", async () => {
    const view = { title: "Quiz night", venue: "", phase: "lobby", pin: "123456", joinAddress: "x/join", teams: [], secondsLeft: null, question: null };
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => view })));
    render(<VenueScreen />);
    expect(await screen.findByText("Quiz night")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Quiz Night Drama" })).toBeInTheDocument();
    // The header sits on the ink around the ticket, so it takes the dark screen's colours.
    expect(screen.getByRole("banner")).toHaveAttribute("data-theme", "lights-down");
  });
});
