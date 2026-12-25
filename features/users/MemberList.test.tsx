import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Member } from "@/lib/account/members";
import { InviteForm } from "./InviteForm";
import { MemberList } from "./MemberList";

const removeMember = vi.fn<(userId: string) => Promise<{ error?: string }>>();
const updateMemberName = vi.fn<(userId: string, name: string) => Promise<{ error?: string; errors?: { name?: string } }>>();
vi.mock("./inviteActions", () => ({ inviteMember: vi.fn(async () => ({})) }));
vi.mock("./actions", () => ({
  removeMember: (userId: string) => removeMember(userId),
  updateMemberName: (userId: string, name: string) => updateMemberName(userId, name),
}));

const members: Member[] = [
  { userId: "u-owner", email: "owner@example.com", displayName: "Ola Owner", role: "owner", joinedAt: "2026-10-01T10:00:00Z" },
  { userId: "u-admin", email: "admin@example.com", displayName: "", role: "admin", joinedAt: "2026-10-02T10:00:00Z" },
  { userId: "u-host", email: "host@example.com", displayName: "Hana Host", role: "admin", joinedAt: "2026-10-03T10:00:00Z" },
];

describe("MemberList", () => {
  it("shows everyone, but no Remove buttons for admins", () => {
    render(<MemberList members={members} viewer={{ userId: "u-host", role: "admin" }} organizationName="Quiz Night Drama" />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("(you)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
  });

  it("lets only the owner remove people, after confirming, and never themselves", async () => {
    removeMember.mockResolvedValue({});
    const { unmount } = render(<MemberList members={members} viewer={{ userId: "u-admin", role: "admin" }} organizationName="Quiz Night Drama" />);
    expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
    unmount();

    render(<MemberList members={members} viewer={{ userId: "u-owner", role: "owner" }} organizationName="Quiz Night Drama" />);
    expect(screen.queryByRole("button", { name: "Actions for Ola Owner" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Actions for admin@example.com" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove from team" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remove" }));
    expect(removeMember).toHaveBeenCalledWith("u-admin");
  });


  it("lets only the owner edit other people's names", async () => {
    updateMemberName.mockResolvedValue({});
    const { unmount } = render(<MemberList members={members} viewer={{ userId: "u-admin", role: "admin" }} organizationName="Quiz Night Drama" />);
    expect(screen.queryByRole("button", { name: /^Actions for/ })).not.toBeInTheDocument();
    unmount();

    render(<MemberList members={members} viewer={{ userId: "u-owner", role: "owner" }} organizationName="Quiz Night Drama" />);
    expect(screen.queryByRole("button", { name: "Actions for Ola Owner" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Hana Host" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit name" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit name" });
    const field = within(dialog).getByLabelText(/^Name/);
    await userEvent.clear(field);
    await userEvent.type(field, "Hana Wanjiru");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(updateMemberName).toHaveBeenCalledWith("u-host", "Hana Wanjiru");
  });

  it("shows a name problem on the Name field and a signed-out message for the whole form", async () => {
    updateMemberName.mockResolvedValueOnce({ errors: { name: "Enter a name." } }).mockResolvedValueOnce({ error: "You’ve been signed out. Log in again." });
    render(<MemberList members={members} viewer={{ userId: "u-owner", role: "owner" }} organizationName="Quiz Night Drama" />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Hana Host" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit name" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit name" });
    const field = within(dialog).getByLabelText(/^Name/);
    await userEvent.type(field, "!");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(field).toHaveAttribute("aria-invalid", "true"));
    expect(field).toHaveAccessibleDescription("Enter a name.");
    await userEvent.type(field, "?");
    expect(field).not.toHaveAttribute("aria-invalid", "true");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByText("You’ve been signed out. Log in again.")).toBeInTheDocument();
    expect(field).not.toHaveAttribute("aria-invalid", "true");
    expect(field).not.toHaveAccessibleDescription(/signed out/);
  });

  it("asks before closing the edit dialog with a changed name", async () => {
    render(<MemberList members={members} viewer={{ userId: "u-owner", role: "owner" }} organizationName="Quiz Night Drama" />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Hana Host" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit name" }));
    const field = within(await screen.findByRole("dialog", { name: "Edit name" })).getByLabelText(/^Name/);
    await userEvent.type(field, "!");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
    await userEvent.type(field, "{Backspace}");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows each person's role on their row, with a team avatar", () => {
    render(<MemberList members={members} viewer={{ userId: "u-host", role: "admin" }} organizationName="Quiz Night Drama" />);
    const owner = screen.getByText("Ola Owner").closest("li") as HTMLElement;
    expect(owner).toHaveTextContent("Owner");
    expect(owner.querySelector("svg")).not.toBeNull();
  });

  it("asks before closing the invite dialog with an email typed", async () => {
    render(<InviteForm />);
    await userEvent.click(screen.getByRole("button", { name: "Invite someone" }));
    await userEvent.type(await screen.findByLabelText(/^Email address/), "new@example.com");
    await userEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
  });

  it("closes once the invitation is sent and confirms it below", async () => {
    const { inviteMember } = await import("./inviteActions");
    vi.mocked(inviteMember).mockResolvedValueOnce({ sentCount: 1, message: "Invitation sent to new@example.com." });
    render(<InviteForm />);
    await userEvent.click(screen.getByRole("button", { name: "Invite someone" }));
    await userEvent.type(await screen.findByLabelText(/^Email address/), "new@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Send invite" }));
    expect(await screen.findByText("Invitation sent to new@example.com.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("has no Done button: Send invite and the close button are the only ways out", async () => {
    render(<InviteForm />);
    await userEvent.click(screen.getByRole("button", { name: "Invite someone" }));
    await screen.findByLabelText(/^Email address/);
    expect(screen.queryByRole("button", { name: "Done" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send invite" })).toBeInTheDocument();
  });
});

describe("Edit name field", () => {
  it("shows a name validation error on the Name field and clears it when edited", async () => {
    updateMemberName.mockResolvedValue({ errors: { name: "Enter a name under 80 characters." } });
    render(<MemberList members={members} viewer={{ userId: "u-owner", role: "owner" }} organizationName="Quiz Night Drama" />);
    await userEvent.click(screen.getByRole("button", { name: "Actions for admin@example.com" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /Edit name/ }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText(/Name/), "Sam");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    const field = within(dialog).getByLabelText(/Name/);
    expect(await within(dialog).findByText("Enter a name under 80 characters.")).toBeInTheDocument();
    expect(field).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(field, "m");
    expect(within(dialog).queryByText("Enter a name under 80 characters.")).not.toBeInTheDocument();
  });
});
