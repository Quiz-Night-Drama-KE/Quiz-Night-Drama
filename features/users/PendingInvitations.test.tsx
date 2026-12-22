import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PendingInvitations } from "./PendingInvitations";

const inviteMember = vi.fn(async () => ({ message: "Invitation sent to old@example.com." }));
const refresh = vi.fn();
vi.mock("./inviteActions", () => ({ inviteMember: () => inviteMember(), cancelInvitation: vi.fn(async () => ({})) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const invitations = [
  { id: "i1", email: "new@example.com", role: "admin" as const, expiresAt: "2999-01-01T00:00:00Z" },
  { id: "i2", email: "old@example.com", role: "admin" as const, expiresAt: "2020-01-01T00:00:00Z" },
];

describe("PendingInvitations", () => {
  it("marks an expired invitation and sends it again from its menu, with the message on its row", async () => {
    render(<PendingInvitations invitations={invitations} manageable={["admin", "host"]} />);
    const expired = screen.getByText("old@example.com").closest("li") as HTMLElement;
    expect(expired).toHaveTextContent("Expired");
    expect(screen.getByText("new@example.com").closest("li")).not.toHaveTextContent("Expired");

    await userEvent.click(screen.getByRole("button", { name: "Actions for the invitation to old@example.com" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Send again" }));
    await waitFor(() => expect(expired).toHaveTextContent("Invitation sent to old@example.com."));
    expect(refresh).toHaveBeenCalled();
  });

  it("offers no menu for invitations the viewer can't manage", () => {
    render(<PendingInvitations invitations={invitations} manageable={[]} />);
    expect(screen.queryByRole("button", { name: /^Actions for/ })).not.toBeInTheDocument();
  });
});
