import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Member } from "@/lib/account/members";
import { InviteForm } from "./InviteForm";
import { MemberList } from "./MemberList";

const removeMember = vi.fn<(userId: string) => Promise<{ error?: string }>>();
const updateMemberName = vi.fn<(userId: string, name: string) => Promise<{ error?: string }>>();
vi.mock("./inviteActions", () => ({ inviteMember: vi.fn(async () => ({})) }));
vi.mock("./actions", () => ({
  removeMember: (userId: string) => removeMember(userId),
  updateMemberName: (userId: string, name: string) => updateMemberName(userId, name),
}));

const members: Member[] = [
  { userId: "u-owner", email: "owner@example.com", displayName: "Ola Owner", role: "owner", joinedAt: "2026-10-01T10:00:00Z" },
  { userId: "u-admin", email: "admin@example.com", displayName: "", role: "admin", joinedAt: "2026-10-02T10:00:00Z" },
  { userId: "u-host", email: "host@example.com", displayName: "Hana Host", role: "host", joinedAt: "2026-10-03T10:00:00Z" },
];

describe("MemberList", () => {
  it("shows everyone, but no Remove buttons for hosts", () => {
    render(<MemberList members={members} viewer={{ userId: "u-host", role: "host" }} organizationName="Quiz Night Drama" />);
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
    expect(screen.queryByRole("button", { name: "Remove Ola Owner" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove admin@example.com" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Remove" }));
    expect(removeMember).toHaveBeenCalledWith("u-admin");
  });


  it("lets only the owner edit other people's names", async () => {
    updateMemberName.mockResolvedValue({});
    const { unmount } = render(<MemberList members={members} viewer={{ userId: "u-admin", role: "admin" }} organizationName="Quiz Night Drama" />);
    expect(screen.queryByRole("button", { name: /^Edit/ })).not.toBeInTheDocument();
    unmount();

    render(<MemberList members={members} viewer={{ userId: "u-owner", role: "owner" }} organizationName="Quiz Night Drama" />);
    expect(screen.queryByRole("button", { name: "Edit Ola Owner" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Edit Hana Host" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit details" });
    const field = within(dialog).getByLabelText("Name");
    await userEvent.clear(field);
    await userEvent.type(field, "Hana Wanjiru");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(updateMemberName).toHaveBeenCalledWith("u-host", "Hana Wanjiru");
  });

  it("asks before closing the edit dialog with a changed name", async () => {
    render(<MemberList members={members} viewer={{ userId: "u-owner", role: "owner" }} organizationName="Quiz Night Drama" />);
    await userEvent.click(screen.getByRole("button", { name: "Edit Hana Host" }));
    const field = within(await screen.findByRole("dialog", { name: "Edit details" })).getByLabelText("Name");
    await userEvent.type(field, "!");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
    await userEvent.type(field, "{Backspace}");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("asks before closing the invite dialog with an email typed", async () => {
    render(<InviteForm />);
    await userEvent.click(screen.getByRole("button", { name: "Invite someone" }));
    await userEvent.type(await screen.findByLabelText("Email address"), "new@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
  });
});
