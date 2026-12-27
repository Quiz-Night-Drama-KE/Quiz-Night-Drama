import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { JoinPinPanel } from "./JoinPinPanel";

describe("JoinPinPanel", () => {
  it("labels the PIN field with the page's one task and says where the PIN is", () => {
    render(<JoinPinPanel />);
    expect(screen.getByRole("heading", { level: 1, name: "Join tonight’s quiz." })).toBeInTheDocument();
    const pin = screen.getByLabelText("Join tonight’s quiz.");
    expect(pin).toHaveAccessibleDescription(/Type the PIN shown on the venue screen/);
  });

  it("asks for all six digits before going to /join", async () => {
    render(<JoinPinPanel />);
    const pin = screen.getByLabelText("Join tonight’s quiz.");
    await userEvent.type(pin, "12345");
    await userEvent.click(screen.getByRole("button", { name: "Join" }));
    expect(screen.getByText("Enter all six digits from the venue screen.")).toBeVisible();
    expect(pin).toHaveAttribute("aria-invalid", "true");
  });

  it("formats the PIN as 123 456 and sends it to /join", async () => {
    render(<JoinPinPanel />);
    const pin = screen.getByLabelText("Join tonight’s quiz.");
    await userEvent.type(pin, "123456");
    expect(pin).toHaveValue("123 456");
    expect(pin.closest("form")).toHaveAttribute("action", "/join");
  });
});
