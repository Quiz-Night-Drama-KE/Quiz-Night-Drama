import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";

const mocks = vi.hoisted(() => ({ cookieStore: { set: vi.fn() }, rpc: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => mocks.cookieStore }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(), ACTIVE_ORG_COOKIE: "tn_org" }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: mocks.rpc }) }));

const { switchOrganization, respondToInvitation } = await import("./actions");

const ORG_A = "00000000-0000-4000-8000-00000000000a";
const ORG_B = "00000000-0000-4000-8000-00000000000b";
const INVITATION = "00000000-0000-4000-8000-0000000000c1";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue({ orgIds: [ORG_A] } as never);
  mocks.rpc.mockResolvedValue({ data: ORG_A, error: null });
});

describe("switchOrganization", () => {
  it("needs a signed-in host", async () => {
    vi.mocked(getHost).mockResolvedValue(null);
    expect((await switchOrganization(ORG_A)).error).toContain("signed out");
  });

  it("refuses a malformed id and an organization the host isn't in", async () => {
    expect((await switchOrganization("nope")).error).toContain("not a member");
    expect((await switchOrganization(ORG_B)).error).toContain("not a member");
    expect(mocks.cookieStore.set).not.toHaveBeenCalled();
  });

  it("remembers the organization and goes home", async () => {
    await expect(switchOrganization(ORG_A)).rejects.toThrow(/REDIRECT/);
    expect(mocks.cookieStore.set).toHaveBeenCalledWith("tn_org", ORG_A, expect.objectContaining({ httpOnly: true }));
  });
});

describe("respondToInvitation", () => {
  it("rejects a bad id or a non-boolean answer without calling the database", async () => {
    expect((await respondToInvitation("x", true)).error).toContain("couldn’t be found");
    expect((await respondToInvitation(INVITATION, "yes" as never)).error).toContain("couldn’t be found");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("accepting switches to the new organization", async () => {
    await expect(respondToInvitation(INVITATION, true)).rejects.toThrow(/REDIRECT/);
    expect(mocks.rpc).toHaveBeenCalledWith("respond_to_invitation", { target_invitation_id: INVITATION, accept: true });
    expect(mocks.cookieStore.set).toHaveBeenCalledWith("tn_org", ORG_A, expect.anything());
  });

  it("declining changes nothing else", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    expect(await respondToInvitation(INVITATION, false)).toEqual({});
    expect(mocks.cookieStore.set).not.toHaveBeenCalled();
  });

  it("explains an invitation for another email and an expired one", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "x" } });
    expect((await respondToInvitation(INVITATION, true)).error).toContain("isn’t for your email");
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "22023", message: "x" } });
    expect((await respondToInvitation(INVITATION, true)).error).toContain("expired");
    mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "XX", message: "x" } });
    expect((await respondToInvitation(INVITATION, true)).error).toBe("That didn’t work. Try again.");
  });
});
