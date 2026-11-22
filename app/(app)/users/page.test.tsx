import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(), useRouter: () => ({ refresh: vi.fn() }) }));
const listInvitations = vi.fn();
vi.mock("@/features/users/queries", () => ({
  listMembers: vi.fn(async () => [{ userId: "u1", name: "Owner", email: "owner@example.com", role: "owner" }]),
  listInvitations: (...args: unknown[]) => listInvitations(...args),
}));
vi.mock("@/features/users/PendingInvitations", () => ({ PendingInvitations: () => <p>Waiting to accept</p> }));
vi.mock("@/features/users/MemberList", () => ({ MemberList: () => <p>Member list</p> }));
vi.mock("@/features/users/InviteForm", () => ({ InviteForm: () => <button type="button">Invite</button> }));
const getHost = vi.fn();
vi.mock("@/lib/auth/host", () => ({ getHost: () => getHost() }));

const UsersPage = (await import("./page")).default;

/** Renders the async server component inside the page's Suspense boundary. */
async function renderUsers() {
  const page = UsersPage() as ReactElement<{ children: ReactElement[] }>;
  const boundary = page.props.children[1] as ReactElement<{ children: ReactElement }>;
  const inner = boundary.props.children as ReactElement & { type: (props: unknown) => Promise<ReactElement> };
  render(await inner.type(inner.props));
}

const host = (role: string) => ({ userId: "u1", orgId: "o1", role, supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { name: "Quiz Night Drama" } }) }) }) }) } });

describe("Team page invitations", () => {
  beforeEach(() => listInvitations.mockReset().mockResolvedValue([{ id: "i1" }]));

  it("shows the owner who's waiting to accept", async () => {
    getHost.mockResolvedValue(host("owner"));
    await renderUsers();
    expect(screen.getByText("Waiting to accept")).toBeInTheDocument();
    expect(listInvitations).toHaveBeenCalled();
  });

  it("doesn't show admins the invitations, or even load them", async () => {
    getHost.mockResolvedValue(host("admin"));
    await renderUsers();
    expect(screen.queryByText("Waiting to accept")).not.toBeInTheDocument();
    expect(listInvitations).not.toHaveBeenCalled();
    expect(screen.getByText("Member list")).toBeInTheDocument();
  });
});
