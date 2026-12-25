import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { JoinState } from "../actions";
import { JoinForm } from "./JoinForm";

const joinGame = vi.fn<(previous: JoinState, formData: FormData) => Promise<JoinState>>();
const rejoinTeam = vi.fn<(previous: JoinState, formData: FormData) => Promise<JoinState>>();
vi.mock("../actions", () => ({
  joinGame: (previous: JoinState, formData: FormData) => joinGame(previous, formData),
  rejoinTeam: (previous: JoinState, formData: FormData) => rejoinTeam(previous, formData),
}));
let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search) }));

describe("JoinForm", () => {
  beforeEach(() => {
    joinGame.mockReset();
    rejoinTeam.mockReset();
    search = "";
  });

  it("marks the PIN and the team name or code as required", async () => {
    render(<JoinForm />);
    expect(screen.getByLabelText(/^Game PIN/)).toBeRequired();
    expect(screen.getByLabelText(/^Team name/)).toBeRequired();
    await userEvent.click(screen.getByRole("button", { name: /Already playing/ }));
    expect(screen.getByLabelText(/^Team code/)).toBeRequired();
  });


  it("doesn't carry a typed team name into the team code when switching to rejoin, or back", async () => {
    render(<JoinForm />);
    await userEvent.type(screen.getByLabelText(/^Team name/), "Owls");
    await userEvent.click(screen.getByRole("button", { name: "Already playing? Rejoin your team" }));
    expect(screen.getByLabelText(/^Team code/)).toHaveValue("");
    await userEvent.type(screen.getByLabelText(/^Team code/), "K7Q2M");
    await userEvent.click(screen.getByRole("button", { name: "Join as a new team instead" }));
    expect(screen.getByLabelText(/^Team name/)).toHaveValue("");
  });

  it("formats the PIN as it's typed and sends the digits", async () => {
    joinGame.mockResolvedValue({});
    render(<JoinForm />);
    await userEvent.type(screen.getByLabelText(/^Game PIN/), "48a2913");
    expect(screen.getByLabelText(/^Game PIN/)).toHaveValue("482 913");
    await userEvent.type(screen.getByLabelText(/^Team name/), "Brainiacs");
    await userEvent.click(screen.getByRole("button", { name: "Join the game" }));
    await waitFor(() => expect(joinGame).toHaveBeenCalled());
    expect(joinGame.mock.calls[0][1].get("pin")).toBe("482 913");
    expect(joinGame.mock.calls[0][1].get("name")).toBe("Brainiacs");
  });

  it("fills the PIN from a scanned QR code's link", () => {
    search = "pin=482913";
    render(<JoinForm />);
    expect(screen.getByLabelText(/^Game PIN/)).toHaveValue("482 913");
  });

  it("shows a wrong PIN on the PIN field", async () => {
    joinGame.mockResolvedValue({ error: "No game is running with that PIN. Check the venue screen.", field: "pin", pin: "111111", name: "Brainiacs" });
    render(<JoinForm />);
    await userEvent.click(screen.getByRole("button", { name: "Join the game" }));
    expect(await screen.findByText("No game is running with that PIN. Check the venue screen.")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Game PIN/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/^Team name/)).toHaveValue("Brainiacs");
  });

  it("rejoins a team on a new phone with the PIN and team code", async () => {
    rejoinTeam.mockResolvedValue({});
    render(<JoinForm />);
    await userEvent.click(screen.getByRole("button", { name: "Already playing? Rejoin your team" }));
    expect(screen.getByRole("heading", { name: "Rejoin your team" })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Team name/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Game PIN/), "482913");
    await userEvent.type(screen.getByLabelText(/^Team code/), "K7Q2M");
    await userEvent.click(screen.getByRole("button", { name: "Rejoin my team" }));
    await waitFor(() => expect(rejoinTeam).toHaveBeenCalled());
    const sent = rejoinTeam.mock.calls[0][1];
    expect([sent.get("pin"), sent.get("code")]).toEqual(["482 913", "K7Q2M"]);
    expect(joinGame).not.toHaveBeenCalled();
  });

  it("clears a field's error as soon as that field is edited", async () => {
    joinGame.mockResolvedValue({ error: "No game is running with that PIN. Check the venue screen.", field: "pin", pin: "111111", name: "Brainiacs" });
    render(<JoinForm />);
    await userEvent.click(screen.getByRole("button", { name: "Join the game" }));
    expect(await screen.findByText("No game is running with that PIN. Check the venue screen.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Game PIN/), "2");
    expect(screen.queryByText("No game is running with that PIN. Check the venue screen.")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Game PIN/)).not.toHaveAttribute("aria-invalid", "true");
  });
});
