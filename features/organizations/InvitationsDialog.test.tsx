import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InvitationsDialog } from "./InvitationsDialog";

vi.mock("./actions", () => ({ respondToInvitation: vi.fn(async () => ({})) }));

const invitation = { id: "i1", orgId: "o1", organizationName: "Pub Co", role: "admin" as const, invitedBy: "Sam" };

describe("InvitationsDialog", () => {
  it("shows an invitation as a pop-up, not a banner, with Join and Decline", () => {
    render(<InvitationsDialog invitations={[invitation]} />);
    const dialog = screen.getByRole("dialog", { name: "You’re invited" });
    expect(dialog).toHaveTextContent("Sam invited you to Pub Co");
    expect(screen.getByRole("button", { name: "Join Pub Co" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decline" })).toBeInTheDocument();
  });

  it("closes with Later", async () => {
    render(<InvitationsDialog invitations={[invitation, { ...invitation, id: "i2", organizationName: "Bar Ltd" }]} />);
    expect(screen.getByRole("dialog", { name: "You have 2 invitations" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Later" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
