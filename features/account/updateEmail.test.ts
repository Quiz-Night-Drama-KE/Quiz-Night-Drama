// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateUser = vi.fn();
const getUser = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ origin: "http://localhost:3000" }), cookies: async () => ({ set: vi.fn(), delete: vi.fn() }) }));
vi.mock("@/lib/storage/organizationImages", () => ({ removeOrganizationImages: vi.fn() }));
vi.mock("@/lib/auth/host", () => ({ ACTIVE_ORG_COOKIE: "org", getHost: async () => ({ email: "host@example.com", supabase: { auth: { updateUser, getUser } } }) }));

const { updateEmail } = await import("./actions");

function form(email: string): FormData {
  const data = new FormData();
  data.set("email", email);
  return data;
}

describe("updateEmail", () => {
  beforeEach(() => {
    updateUser.mockReset().mockResolvedValue({ error: null });
    getUser.mockReset().mockResolvedValue({ data: { user: { email: "host@example.com" } } });
  });

  it("asks the host to confirm from both addresses, since secure email change sends a link to each", async () => {
    const result = await updateEmail({}, form("new@example.com"));
    expect(result.message).toBe("Confirm the change from both your current email and new@example.com. Until then, keep signing in with your current email.");
    expect(updateUser).toHaveBeenCalledWith({ email: "new@example.com" }, { emailRedirectTo: "http://localhost:3000/auth/callback?next=/account" });
  });

  it("refuses the address already in use", async () => {
    expect(await updateEmail({}, form("HOST@example.com"))).toEqual({ error: "That’s already your email address." });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("checks against the email as it is now, not the session's older copy, after a change", async () => {
    // The session still says host@example.com, but the change to new@example.com went through.
    getUser.mockResolvedValue({ data: { user: { email: "new@example.com" } } });
    expect((await updateEmail({}, form("host@example.com"))).message).toMatch("Confirm the change");
    expect(await updateEmail({}, form("new@example.com"))).toEqual({ error: "That’s already your email address." });
  });
});
