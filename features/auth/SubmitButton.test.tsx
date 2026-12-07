import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SubmitButton } from "./SubmitButton";

describe("SubmitButton", () => {
  it("can be pressed once the human check has passed", () => {
    render(<SubmitButton isPending={false} pendingLabel="Signing in…" captchaReady>Login</SubmitButton>);
    expect(screen.getByRole("button", { name: "Login" })).toBeEnabled();
  });

  it("waits, and says why, while the human check is still running", () => {
    render(<SubmitButton isPending={false} pendingLabel="Signing in…" captchaReady={false}>Login</SubmitButton>);
    expect(screen.getByRole("button", { name: "Checking you’re human…" })).toBeDisabled();
  });

  it("shows the pending label while sending", () => {
    render(<SubmitButton isPending pendingLabel="Signing in…" captchaReady>Login</SubmitButton>);
    expect(screen.getByRole("button", { name: "Signing in…" })).toBeDisabled();
  });

  it("is ready by default for forms without a human check", () => {
    render(<SubmitButton isPending={false} pendingLabel="Saving…">Save</SubmitButton>);
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });
});
