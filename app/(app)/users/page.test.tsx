import { render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(), useRouter: () => ({ refresh: vi.fn() }) }));
const listInvitations = vi.fn();
const listMembers = vi.fn();
const OWNER = { userId: "u1", displayName: "Ola Owner", email: "owner@example.com", role: "owner" };
const ADMIN = { userId: "u2", displayName: "", email: "admin@example.com", role: "admin" };
vi.mock("@/features/users/queries", () => ({
  listMembers: (...args: unknown[]) => listMembers(...args),
  listInvitations: (...args: unknown[]) => listInvitations(...args),
}));
vi.mock("@/features/users/PendingInvitations", () => ({ PendingInvitations: () => <p>Invited list</p> }));
vi.mock("@/features/users/MemberList", () => ({ MemberList: () => <p>Member list</p> }));
vi.mock("@/features/users/InviteForm", () => ({ InviteForm: () => <button type="button">Invite</button> }));
const getHost = vi.fn();
vi.mock("@/lib/auth/host", () => ({ getHost: () => getHost() }));

const UsersPage = (await import("./page")).default;

/** Renders the async server component inside the page's Suspense boundary. */
async function renderUsers() {
  const boundary = UsersPage() as ReactElement<{ children: ReactElement }>;
  const inner = boundary.props.children as ReactElement & { type: (props: unknown) => Promise<ReactElement> };
  render(await inner.type(inner.props));
}

const host = (role: string) => ({ userId: "u1", orgId: "o1", role, supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { name: "Quiz Night Drama" } }) }) }) }) } });

describe("Team page invitations", () => {
  beforeEach(() => {
    listInvitations.mockReset().mockResolvedValue([{ id: "i1" }]);
    listMembers.mockReset().mockResolvedValue([OWNER, ADMIN]);
  });

  it("shows the owner who's waiting to accept", async () => {
    getHost.mockResolvedValue(host("owner"));
    await renderUsers();
    expect(screen.getByText("Invited list")).toBeInTheDocument();
    expect(listInvitations).toHaveBeenCalled();
  });

  it("doesn't show admins the invitations, or even load them", async () => {
    getHost.mockResolvedValue(host("admin"));
    await renderUsers();
    expect(screen.queryByText("Invited list")).not.toBeInTheDocument();
    expect(listInvitations).not.toHaveBeenCalled();
    expect(screen.getByText("Member list")).toBeInTheDocument();
  });

  it("explains what each role can do", async () => {
    getHost.mockResolvedValue(host("admin"));
    await renderUsers();
    expect(screen.getByText(/invites or removes people/)).toBeInTheDocument();
    expect(screen.getByText(/can rename the organization/)).toBeInTheDocument();
    // Everyone hosts nights, so there's no separate Host role in the key.
    const key = screen.getByLabelText("What each role can do");
    expect(within(key).getAllByRole("term").map((term) => term.textContent)).toEqual(["Owner", "Admin"]);
  });

  it("tells admins and hosts who to ask to add someone", async () => {
    getHost.mockResolvedValue(host("host"));
    await renderUsers();
    expect(screen.getByText("To add someone, ask Ola Owner.")).toBeInTheDocument();
  });

  it("gives an owner on their own an empty state with Invite as its only button", async () => {
    listMembers.mockResolvedValue([OWNER]);
    listInvitations.mockResolvedValue([]);
    getHost.mockResolvedValue(host("owner"));
    await renderUsers();
    expect(screen.getByRole("heading", { name: "Just you so far" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Invite" })).toHaveLength(1);
    expect(screen.getByText("Setup step 3 of 4")).toBeInTheDocument();
  });
});
