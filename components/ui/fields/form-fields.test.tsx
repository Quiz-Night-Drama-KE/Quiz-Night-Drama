import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { EmailField, PasswordField, TextareaField, TextField } from "./form-fields";

const RULES = [
  { key: "length", label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { key: "mix", label: "A letter and a number", test: (value: string) => /[a-z]/i.test(value) && /\d/.test(value) },
];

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
    render(<PasswordField autoComplete="new-password" rules={RULES} />);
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

  it("links the rules list to the input", () => {
    render(<PasswordField autoComplete="new-password" rules={RULES} error="Too short." />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-describedby", "password-error password-rules");
  });

  it("shows a label action beside the label", () => {
    render(<PasswordField autoComplete="current-password" labelAction={<a href="/forgot">Forgot password?</a>} />);
    expect(screen.getByRole("link", { name: "Forgot password?" })).toBeInTheDocument();
  });
});

describe("TextField", () => {
  it("defaults its id to the name and shows the placeholder", () => {
    render(
      <TextField
        name="team"
        label="Team name"
        placeholder="e.g. The Titans"
        maxLength={30}
      />,
    );
    const input = screen.getByLabelText("Team name");
    expect(input).toHaveAttribute("id", "team");
    expect(input).toHaveAttribute("name", "team");
    expect(input).toHaveAttribute("placeholder", "e.g. The Titans");
    expect(input).toHaveAttribute("maxlength", "30");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("wires the hint and error to the input", () => {
    render(<TextField name="team" label="Team name" hint="Shown on the leaderboard." error="Enter a team name." />);
    const input = screen.getByLabelText("Team name");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", "team-hint team-error");
    expect(input).toHaveAccessibleDescription("Shown on the leaderboard. Enter a team name.");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a team name.");
  });

  it("marks required fields with a hidden asterisk", () => {
    render(<TextField id="night-title" name="title" label="Title" required />);
    const input = screen.getByRole("textbox", { name: /Title/ });
    expect(input).toHaveAttribute("id", "night-title");
    expect(input).toBeRequired();
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden");
  });
});

describe("EmailField", () => {
  it("is an email input named email", () => {
    render(<EmailField error="Enter your email." />);
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("name", "email");
    expect(input).toHaveAttribute("autocomplete", "email");
    expect(input).toHaveAttribute("aria-describedby", "email-error");
  });
});

describe("TextareaField", () => {
  it("labels a textarea and wires its hint and error", () => {
    render(<TextareaField name="notes" label="Notes" hint="Optional." error="Too long." placeholder="Anything else" />);
    const textarea = screen.getByLabelText("Notes");
    expect(textarea.tagName).toBe("TEXTAREA");
    expect(textarea).toHaveAttribute("placeholder", "Anything else");
    expect(textarea).toHaveAccessibleDescription("Optional. Too long.");
  });
});
