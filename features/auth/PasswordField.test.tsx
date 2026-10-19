import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PasswordField } from "./PasswordField";

describe("PasswordField", () => {
  it("shows and hides the password", async () => {
    render(<PasswordField autoComplete="current-password" />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("ticks off the rules while typing", async () => {
    render(<PasswordField autoComplete="new-password" showRules />);
    const input = screen.getByLabelText("Password");

    await userEvent.type(input, "abcdefgh");
    expect(screen.getByText("At least 8 characters")).toHaveTextContent("(done)");
    expect(screen.getByText("A letter and a number")).toHaveTextContent("(not yet)");

    await userEvent.type(input, "1");
    expect(screen.getByText("A letter and a number")).toHaveTextContent("(done)");
  });

  it("links its error to the input", () => {
    render(<PasswordField autoComplete="current-password" error="Enter your password." />);
    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter your password.");
  });
});
