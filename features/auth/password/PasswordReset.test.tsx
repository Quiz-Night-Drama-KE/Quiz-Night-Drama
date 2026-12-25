import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { ResetPasswordForm } from "./ResetPasswordForm";
import type { AuthFormState } from "../schema";

type Action = (previous: AuthFormState, formData: FormData) => Promise<AuthFormState>;
const requestPasswordReset = vi.fn<Action>();
const updatePassword = vi.fn<Action>();
vi.mock("../actions", () => ({
  requestPasswordReset: (previous: AuthFormState, formData: FormData) => requestPasswordReset(previous, formData),
  updatePassword: (previous: AuthFormState, formData: FormData) => updatePassword(previous, formData),
}));

describe("ForgotPasswordForm", () => {
  it("marks the email as required", () => {
    render(<ForgotPasswordForm />);
    expect(screen.getByLabelText(/^Email/)).toBeRequired();
    expect(document.body).toHaveTextContent("Email *");
  });


  beforeEach(() => requestPasswordReset.mockReset());

  it("shows an example email inside the empty field", () => {
    render(<ForgotPasswordForm />);
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute("placeholder", "Enter your email e.g. alex@quiznights.com");
  });

  it("sends the reset link and says to check email", async () => {
    requestPasswordReset.mockResolvedValue({ done: true, email: "host@example.com" });
    render(<ForgotPasswordForm />);

    await userEvent.type(screen.getByLabelText(/^Email/), "host@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    expect(screen.getByText(/a reset link is on its way/)).toHaveTextContent("host@example.com");
    expect(requestPasswordReset.mock.calls[0][1].get("email")).toBe("host@example.com");
    expect(screen.getByRole("link", { name: "Back to login" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("shows an email error on the field", async () => {
    requestPasswordReset.mockResolvedValue({ errors: { email: "Enter an email address like name@example.com." }, email: "host@" });
    render(<ForgotPasswordForm />);

    await userEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    const email = screen.getByLabelText(/^Email/);
    await waitFor(() => expect(email).toHaveFocus());
    expect(email).toHaveAccessibleDescription("Enter an email address like name@example.com.");
  });
});

describe("ResetPasswordForm", () => {
  it("marks the new password as required", () => {
    render(<ResetPasswordForm />);
    expect(screen.getByLabelText(/^New password/)).toBeRequired();
    expect(document.body).toHaveTextContent("New password *");
  });


  beforeEach(() => updatePassword.mockReset());

  it("checks the new password's rules while typing and sends it", async () => {
    updatePassword.mockResolvedValue({});
    render(<ResetPasswordForm />);
    const password = screen.getByLabelText(/^New password/);

    await userEvent.type(password, "trivia2026");
    expect(screen.getByText("At least 8 characters")).toHaveTextContent("(done)");
    expect(screen.getByText("A letter and a number")).toHaveTextContent("(done)");
    await userEvent.click(screen.getByRole("button", { name: "Save new password" }));

    await waitFor(() => expect(updatePassword).toHaveBeenCalled());
    expect(updatePassword.mock.calls[0][1].get("password")).toBe("trivia2026");
  });

  it("explains an expired link", async () => {
    updatePassword.mockResolvedValue({ errors: { form: "Your reset link has expired. Ask for a new one." } });
    render(<ResetPasswordForm />);

    await userEvent.type(screen.getByLabelText(/^New password/), "trivia2026");
    await userEvent.click(screen.getByRole("button", { name: "Save new password" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Your reset link has expired.");
  });
});
