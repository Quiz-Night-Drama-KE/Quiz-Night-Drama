import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WelcomeForm } from "./WelcomeForm";

vi.mock("./welcomeActions", () => ({
  completeInvitation: vi.fn(async () => ({})),
}));

describe("WelcomeForm", () => {
  it("shows the same example placeholders as sign-up", () => {
    render(
      <WelcomeForm
        invitationId="00000000-0000-4000-8000-000000000001"
        organizationName="Quiz Night Drama"
      />,
    );
    expect(screen.getByLabelText("Your name")).toHaveAttribute(
      "placeholder",
      "Enter your name e.g. Alex Kimani",
    );
    expect(screen.getByLabelText("Choose a password")).toHaveAttribute(
      "placeholder",
      "Enter your password",
    );
  });
});
