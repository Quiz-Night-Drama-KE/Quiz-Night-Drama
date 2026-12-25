import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignInForm } from "./SignInForm";
import type { AuthFormState } from "../schema";

const signIn = vi.fn<(previous: AuthFormState, formData: FormData) => Promise<AuthFormState>>();
vi.mock("../actions", () => ({ signIn: (previous: AuthFormState, formData: FormData) => signIn(previous, formData) }));

describe("SignInForm", () => {
  beforeEach(() => signIn.mockReset());

  it("marks both fields as required", () => {
    render(<SignInForm />);
    for (const label of [/^Email/, /^Password/]) expect(screen.getByLabelText(label)).toBeRequired();
    expect(document.body).toHaveTextContent("Email *");
    expect(document.body).toHaveTextContent("Password *");
  });


  it("shows example values inside the empty fields", () => {
    render(<SignInForm />);
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute("placeholder", "alex@quiznights.com");
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute("placeholder", "Enter your password");
  });

  it("puts the forgot password link after the password field", () => {
    render(<SignInForm />);
    const password = screen.getByLabelText(/^Password/);
    const forgot = screen.getByRole("link", { name: "Forgot password?" });
    expect(forgot).toHaveAttribute("href", "/forgot-password");
    expect(password.compareDocumentPosition(forgot) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("shows field errors, focuses the first, and clears each one while it's fixed", async () => {
    signIn.mockResolvedValue({
      errors: { email: "Enter your email.", password: "Enter your password." },
      email: "",
    });
    render(<SignInForm />);

    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    const email = screen.getByLabelText(/^Email/);
    await waitFor(() => expect(email).toHaveFocus());
    expect(email).toHaveAccessibleDescription("Enter your email.");
    expect(screen.getByLabelText(/^Password/)).toHaveAccessibleDescription("Enter your password.");

    await userEvent.type(email, "h");

    expect(email).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText("Enter your email.")).not.toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
  });

  it("keeps the email and shows a form error when sign-in fails", async () => {
    signIn.mockResolvedValue({ errors: { form: "That email and password don’t match an account." }, email: "host@example.com" });
    render(<SignInForm />);

    await userEvent.type(screen.getByLabelText(/^Email/), "host@example.com");
    await userEvent.type(screen.getByLabelText(/^Password/), "wrong-password1");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That email and password don’t match an account.");
    expect(screen.getByLabelText(/^Email/)).toHaveValue("host@example.com");
    const sent = signIn.mock.calls[0][1];
    expect(sent.get("email")).toBe("host@example.com");
  });

  it("flags a mistyped email on leaving the field and clears it while typing", async () => {
    render(<SignInForm />);
    const email = screen.getByLabelText(/^Email/);
    await userEvent.type(email, "host@");
    await userEvent.tab();
    expect(email).toHaveAccessibleDescription("Enter an email address like name@example.com.");
    await userEvent.type(email, "example.com");
    expect(email).toHaveAttribute("aria-invalid", "false");
  });

  it("signs in for this browser session by default, and keeps the host signed in when ticked", async () => {
    signIn.mockResolvedValue({ errors: { form: "That email and password don’t match an account." }, email: "host@example.com" });
    render(<SignInForm />);
    const remember = screen.getByRole("checkbox", { name: /Keep me signed in/ });
    expect(remember).not.toBeChecked();
    await userEvent.click(remember);
    await userEvent.type(screen.getByLabelText(/^Email/), "host@example.com");
    await userEvent.type(screen.getByLabelText(/^Password/), "Password123");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await screen.findByRole("alert");
    expect(signIn.mock.calls[0][1].get("remember")).toBe("on");
  });
});
