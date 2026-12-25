import { beforeEach, describe, expect, it, vi } from "vitest";
import { getHost } from "@/lib/auth/host";
import { fakeSupabase, hasEq } from "@/lib/testing/fakeSupabase";

const admin = vi.hoisted(() => ({ getUserById: vi.fn(), updateUserById: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ auth: { admin } }) }));

const { removeMember, updateMemberName } = await import("./actions");

const ORG = "00000000-0000-4000-8000-000000000001";
const USER = "00000000-0000-4000-8000-000000000002";

function signIn(role: "owner" | "admin", isMember = true) {
  const fake = fakeSupabase(() => ({ data: isMember ? { user_id: USER } : null }));
  vi.mocked(getHost).mockResolvedValue({ supabase: fake.supabase, orgId: ORG, role } as never);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getHost).mockResolvedValue(null);
  admin.getUserById.mockResolvedValue({ data: { user: { user_metadata: { avatar: "a" } } }, error: null });
  admin.updateUserById.mockResolvedValue({ error: null });
});

describe("removeMember", () => {
  it("rejects a bad id and a signed-out caller", async () => {
    expect((await removeMember("nope")).error).toContain("couldn’t be found");
    expect((await removeMember(USER)).error).toContain("signed out");
  });

  it("removes only from the caller's organization", async () => {
    const fake = signIn("owner");
    expect(await removeMember(USER)).toEqual({});
    expect(fake.rpc).toHaveBeenCalledWith("remove_organization_member", { target_org_id: ORG, target_user_id: USER });
  });

  it("explains the database's refusals and hides other errors", async () => {
    const fake = signIn("admin");
    fake.rpc.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "x" } });
    expect((await removeMember(USER)).error).toBe("Only the organization’s owner can remove people.");
    fake.rpc.mockResolvedValueOnce({ data: null, error: { code: "XX000", message: "secret detail" } });
    expect((await removeMember(USER)).error).toBe("They couldn’t be removed. Try again.");
  });
});

describe("updateMemberName", () => {
  it("never touches the account for an admin, a stranger to the org, or an empty name", async () => {
    signIn("admin");
    expect((await updateMemberName(USER, "New Name")).error).toContain("owner");
    const fake = signIn("owner", false);
    expect((await updateMemberName(USER, "New Name")).error).toBe("That person isn’t in this organization.");
    expect(hasEq(fake.queries[0], "org_id", ORG)).toBe(true);
    signIn("owner");
    expect((await updateMemberName(USER, "   ")).errors?.name).toBeTruthy();
    expect(admin.updateUserById).not.toHaveBeenCalled();
  });

  it("changes only the display name, keeping other metadata", async () => {
    signIn("owner");
    expect(await updateMemberName(USER, "Amina 🎉")).toEqual({});
    expect(admin.updateUserById).toHaveBeenCalledWith(USER, { user_metadata: { avatar: "a", display_name: "Amina 🎉" } });
  });

  it("reports a failed read or save", async () => {
    signIn("owner");
    admin.getUserById.mockResolvedValueOnce({ data: { user: null }, error: { message: "boom" } });
    expect((await updateMemberName(USER, "Amina")).error).toContain("couldn’t be loaded");
    admin.updateUserById.mockResolvedValueOnce({ error: { message: "boom" } });
    expect((await updateMemberName(USER, "Amina")).error).toContain("couldn’t be saved");
  });
});
