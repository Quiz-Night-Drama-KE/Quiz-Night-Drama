import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { JoinState } from "./actions";
import { JoinForm } from "./JoinForm";

const joinGame = vi.fn<(previous: JoinState, formData: FormData) => Promise<JoinState>>();
vi.mock("./actions", () => ({ joinGame: (previous: JoinState, formData: FormData) => joinGame(previous, formData) }));
let search = "";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search) }));

describe("JoinForm", () => {
  beforeEach(() => {
    joinGame.mockReset();
    search = "";
  });

  it("formats the PIN as it's typed and sends the digits", async () => {
    joinGame.mockResolvedValue({});
    render(<JoinForm />);
    await userEvent.type(screen.getByLabelText("Game PIN"), "48a2913");
    expect(screen.getByLabelText("Game PIN")).toHaveValue("482 913");
    await userEvent.type(screen.getByLabelText("Team name"), "Brainiacs");
    await userEvent.click(screen.getByRole("button", { name: "Join the game" }));
    await waitFor(() => expect(joinGame).toHaveBeenCalled());
    expect(joinGame.mock.calls[0][1].get("pin")).toBe("482 913");
    expect(joinGame.mock.calls[0][1].get("name")).toBe("Brainiacs");
  });

  it("fills the PIN from a scanned QR code's link", () => {
    search = "pin=482913";
    render(<JoinForm />);
    expect(screen.getByLabelText("Game PIN")).toHaveValue("482 913");
  });

  it("shows a wrong PIN on the PIN field", async () => {
    joinGame.mockResolvedValue({ error: "No game is running with that PIN. Check the venue screen.", field: "pin", pin: "111111", name: "Brainiacs" });
    render(<JoinForm />);
    await userEvent.click(screen.getByRole("button", { name: "Join the game" }));
    expect(await screen.findByText("No game is running with that PIN. Check the venue screen.")).toBeInTheDocument();
    expect(screen.getByLabelText("Game PIN")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Team name")).toHaveValue("Brainiacs");
  });
});
