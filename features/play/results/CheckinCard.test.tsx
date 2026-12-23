import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Checkin } from "@/lib/live/checkins";
import { CheckinCard } from "./CheckinCard";

const submitCheckin = vi.fn<(choice: number) => Promise<{ error?: string }>>();
vi.mock("../actions", () => ({ submitCheckin: (choice: number) => submitCheckin(choice) }));

const checkin: Checkin = { question: "Coffee count?", answers: ["0", "1", "2", "Lost count"] };

describe("CheckinCard", () => {
  const vibrate = vi.fn();
  beforeEach(() => {
    submitCheckin.mockReset().mockResolvedValue({});
    vibrate.mockReset();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("shows saving on the pick, then locks in with a buzz and a spoken confirmation", async () => {
    let resolve: (value: { error?: string }) => void = () => {};
    submitCheckin.mockImplementation(() => new Promise((done) => (resolve = done)));
    render(<CheckinCard checkin={checkin} choice={null} refresh={vi.fn().mockResolvedValue(undefined)} />);
    await userEvent.click(screen.getByRole("button", { name: "D. Lost count" }));
    expect(vibrate).toHaveBeenCalledWith(30);
    expect(screen.getByRole("button", { name: "D. Lost count" })).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("Locked in!")).not.toBeInTheDocument();
    resolve({});
    expect(await screen.findByText("Locked in!")).toBeInTheDocument();
    expect(screen.getByText("Locked in: Lost count")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "A. 0" })).toBeDisabled();
  });

  it("lets the team pick again when the check-in didn't send", async () => {
    submitCheckin.mockResolvedValueOnce({ error: "Couldn’t send that. Try again." });
    render(<CheckinCard checkin={checkin} choice={null} refresh={vi.fn().mockResolvedValue(undefined)} />);
    await userEvent.click(screen.getByRole("button", { name: "B. 1" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    await waitFor(() => expect(screen.getByRole("button", { name: "B. 1" })).not.toBeDisabled());
    expect(screen.queryByText("Locked in!")).not.toBeInTheDocument();
  });

  it("keeps a pick the team already made", async () => {
    submitCheckin.mockResolvedValueOnce({ error: "Your team has already answered." });
    render(<CheckinCard checkin={checkin} choice={null} refresh={vi.fn().mockResolvedValue(undefined)} />);
    await userEvent.click(screen.getByRole("button", { name: "C. 2" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "C. 2" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "A. 0" })).toBeDisabled();
  });
});
