import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions", () => ({
  signUp: vi.fn(async () => ({ done: true, email: "host@example.com" })),
}));

import { SignUpForm } from "./SignUpForm";

describe("SignUpForm", () => {
  it("marks every field as required", () => {
    render(<SignUpForm />);
    for (const label of [/^Organization name/, /^Your name/, /^Email/, /^Password/]) expect(screen.getByLabelText(label)).toBeRequired();
    expect(document.body).toHaveTextContent("Organization name *");
  });

  it("shows example values inside the empty fields", () => {
    render(<SignUpForm />);
    expect(screen.getByLabelText(/^Organization name/)).toHaveAttribute(
      "placeholder",
      "Enter your quiz business, e.g. “Nairobi Quiz Co.”",
    );
    expect(screen.getByLabelText(/^Your name/)).toHaveAttribute(
      "placeholder",
      "Enter your name e.g. Alex Kimani",
    );
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute(
      "placeholder",
      "Enter your email e.g. alex@quiznights.com",
    );
  });

  it("doesn't promise an email that won't come when the address already has an account", async () => {
    render(<SignUpForm />);
    await userEvent.click(
      screen.getByRole("button", { name: "Create organization" }),
    );
    expect(
      await screen.findByText(/is new to Quiz Night Drama, we’ve sent a link/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Already have an account\? No email is sent/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Reset your password" }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(screen.getByRole("link", { name: "Back to login" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
