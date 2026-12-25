import { beforeEach, describe, expect, it, vi } from "vitest";
import { inviteMember } from "./inviteActions";

const rpc = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ getHost: vi.fn(async () => ({ orgId: "org", supabase: { rpc } })) }));

const form = (email: string) => {
  const data = new FormData();
  data.set("email", email);
  return data;
};

describe("inviteMember errors", () => {
  beforeEach(() => rpc.mockReset());

  it("puts an invalid address on the email field without calling the database", async () => {
    const result = await inviteMember({}, form("nope"));
    expect(result.errors?.email).toBeTruthy();
    expect(result.error).toBeUndefined();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("puts a problem with the address on the email field", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "23505" } });
    const result = await inviteMember({}, form("sam@example.com"));
    expect(result.errors?.email).toBe("That person is already in this organization.");
  });

  it("keeps problems with the whole invitation on the form", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    const result = await inviteMember({}, form("sam@example.com"));
    expect(result.error).toBe("Only the organization’s owner can invite people.");
    expect(result.errors).toBeUndefined();
  });
});
