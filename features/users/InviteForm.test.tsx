import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InviteForm } from "./InviteForm";

const inviteMember = vi.fn();
vi.mock("./inviteActions", () => ({ inviteMember: (...args: unknown[]) => inviteMember(...args) }));

describe("InviteForm", () => {
  it("shows an email problem on the Email field and clears it when edited", async () => {
    inviteMember.mockResolvedValue({ errors: { email: "That person is already in this organization." } });
    render(<InviteForm />);
    await userEvent.click(screen.getByRole("button", { name: "Invite someone" }));
    const field = await screen.findByLabelText(/Email address/);
    await userEvent.type(field, "sam@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Send invite" }));
    expect(await screen.findByText("That person is already in this organization.")).toBeInTheDocument();
    expect(field).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(field, "x");
    expect(screen.queryByText("That person is already in this organization.")).not.toBeInTheDocument();
  });
});
