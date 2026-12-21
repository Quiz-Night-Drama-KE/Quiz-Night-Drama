import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignInForm } from "./SignInForm";
import type { AuthFormState } from "../schema";

const signIn = vi.fn<(previous: AuthFormState, formData: FormData) => Promise<AuthFormState>>();
vi.mock("../actions", () => ({ signIn: (previous: AuthFormState, formData: FormData) => signIn(previous, formData) }));

describe("SignInForm", () => {
  beforeEach(() => signIn.mockReset());

  it("shows example values inside the empty fields", () => {
    render(<SignInForm />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("placeholder", "Enter email e.g. alex@quiznights.com");
    expect(screen.getByLabelText("Password")).toHaveAttribute("placeholder", "Enter your password");
  });

  it("puts the forgot password link after the password field", () => {
    render(<SignInForm />);
    const password = screen.getByLabelText("Password");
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

    await userEvent.click(screen.getByRole("button", { name: "Login" }));

    const email = screen.getByLabelText("Email");
    await waitFor(() => expect(email).toHaveFocus());
    expect(email).toHaveAccessibleDescription("Enter your email.");
    expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("Enter your password.");

    await userEvent.type(email, "h");

    expect(email).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText("Enter your email.")).not.toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
  });

  it("keeps the email and shows a form error when sign-in fails", async () => {
    signIn.mockResolvedValue({ errors: { form: "That email and password don’t match an account." }, email: "host@example.com" });
    render(<SignInForm />);

    await userEvent.type(screen.getByLabelText("Email"), "host@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "wrong-password1");
    await userEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("That email and password don’t match an account.");
    expect(screen.getByLabelText("Email")).toHaveValue("host@example.com");
    const sent = signIn.mock.calls[0][1];
    expect(sent.get("email")).toBe("host@example.com");
  });

});
