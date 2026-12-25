import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";
import { fakeSupabase } from "@/lib/testing/fakeSupabase";

const invite = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ auth: { admin: { inviteUserByEmail: invite } } }) }));

const { inviteMember, cancelInvitation } = await import("./inviteActions");

const ORG = "00000000-0000-4000-8000-000000000001";
const ID = "00000000-0000-4000-8000-000000000002";

const form = (email: string) => {
  const data = new FormData();
  data.set("email", email);
  return data;
};

function signIn(hasAccount = false) {
  const fake = fakeSupabase(() => ({ data: { name: "Acme" } }));
  fake.rpc.mockResolvedValue({ data: [{ invitation_id: ID, has_account: hasAccount }], error: null });
  const supabase = Object.assign(fake.supabase as object, { auth: { getClaims: async () => ({ data: { claims: { user_metadata: {} } } }) } });
  vi.mocked(getHost).mockResolvedValue({ supabase, orgId: ORG, email: "owner@example.com" } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
  invite.mockResolvedValue({ error: null });
});

describe("inviteMember", () => {
  it("rejects a bad email before anything else, and a signed-out caller", async () => {
    expect((await inviteMember({}, form("nope"))).errors?.email).toBeTruthy();
    expect(getHost).not.toHaveBeenCalled();
    expect((await inviteMember({}, form("a@example.com"))).error).toContain("signed out");
  });

  it("always invites as an admin of the caller's organization, whatever the form says", async () => {
    const fake = signIn();
    const data = form("a@example.com");
    data.set("role", "owner");
    const result = await inviteMember({ sentCount: 2 }, data);
    expect(fake.rpc).toHaveBeenCalledWith("create_invitation", { target_org_id: ORG, invite_email: "a@example.com", invite_role: "admin" });
    expect(result).toMatchObject({ sentCount: 3, message: "Invitation sent to a@example.com." });
  });

  it("sends no email to someone who already has an account", async () => {
    signIn(true);
    expect((await inviteMember({}, form("a@example.com"))).message).toContain("already has");
    expect(invite).not.toHaveBeenCalled();
  });

  it("maps rate limit errors and sends nothing", async () => {
    const fake = signIn();
    fake.rpc.mockResolvedValueOnce({ data: null, error: { code: "TNI02", message: "x" } });
    expect((await inviteMember({}, form("a@example.com"))).errors?.email).toContain("Wait 10 minutes");
    expect(invite).not.toHaveBeenCalled();
  });

  it("says the invitation is saved when the email fails", async () => {
    signIn();
    invite.mockResolvedValueOnce({ error: { status: 429, message: "x" } });
    expect(await inviteMember({}, form("a@example.com"))).toMatchObject({ sentCount: 1, error: expect.stringContaining("too many emails") });
    invite.mockResolvedValueOnce({ error: { status: 500, message: "x" } });
    expect((await inviteMember({}, form("a@example.com"))).error).toContain("Try Resend");
    expect(console.error).toHaveBeenCalledTimes(2);
    vi.mocked(console.error).mockClear();
  });
});

describe("cancelInvitation", () => {
  it("checks the id and the session, and explains a refusal", async () => {
    expect((await cancelInvitation("x")).error).toContain("couldn’t be found");
    expect((await cancelInvitation(ID)).error).toContain("signed out");
    const fake = signIn();
    fake.rpc.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "x" } });
    expect((await cancelInvitation(ID)).error).toBe("You can’t cancel this invitation.");
  });
});
