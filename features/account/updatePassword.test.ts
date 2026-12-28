// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateUser = vi.fn();
const getUser = vi.fn();
const signInWithPassword = vi.fn();
const updateUserById = vi.fn();
const leaked = vi.hoisted(() => ({ isLeakedPassword: vi.fn(async (_password: string) => false) }));
vi.mock("@/lib/auth/leakedPassword", () => ({ ...leaked, LEAKED_PASSWORD_MESSAGE: "in a data leak" }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ set: vi.fn(), delete: vi.fn() }) }));
vi.mock("@/lib/storage/organizationImages", () => ({ removeOrganizationImages: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ auth: { admin: { updateUserById } } }) }));
vi.mock("@/lib/auth/host", () => ({ ACTIVE_ORG_COOKIE: "org", getHost: async () => ({ email: "host@example.com", supabase: { auth: { updateUser, getUser, signInWithPassword } } }) }));

const { updatePassword } = await import("./actions");

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const googleOnly = { id: "u1", identities: [{ provider: "google" }], app_metadata: {} };
const withPassword = { id: "u1", identities: [{ provider: "email" }], app_metadata: {} };

describe("updatePassword", () => {
  beforeEach(() => {
    updateUser.mockReset().mockResolvedValue({ error: null });
    signInWithPassword.mockReset().mockResolvedValue({ error: null });
    updateUserById.mockReset().mockResolvedValue({ error: null });
  });

  it("lets a Google-only account set a first password without a current one, and records that it has one", async () => {
    getUser.mockResolvedValue({ data: { user: googleOnly } });
    const result = await updatePassword({}, form({ password: "trivia2026", confirm: "trivia2026" }));
    expect(result.error).toBeUndefined();
    expect(signInWithPassword).not.toHaveBeenCalled();
    expect(updateUser).toHaveBeenCalledWith({ password: "trivia2026" });
    expect(updateUserById).toHaveBeenCalledWith("u1", { app_metadata: { has_password: true } });
  });

  it("still asks for the current password once the account has one", async () => {
    getUser.mockResolvedValue({ data: { user: withPassword } });
    expect(await updatePassword({}, form({ password: "trivia2026", confirm: "trivia2026" }))).toEqual({ error: "Enter your current password." });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("refuses a leaked password, for a change and for a first password", async () => {
    for (const user of [withPassword, googleOnly]) {
      getUser.mockResolvedValue({ data: { user } });
      leaked.isLeakedPassword.mockResolvedValueOnce(true);
      expect(await updatePassword({}, form({ current_password: "old", password: "trivia2026", confirm: "trivia2026" }))).toEqual({ error: "in a data leak" });
    }
    expect(updateUser).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: 400, code: "invalid_credentials" }, "isn’t right"],
    [{ status: 429, code: "over_request_rate_limit" }, "Too many attempts"],
    [{ status: 503 }, "couldn’t be checked right now"],
  ])("blames the current password only when it's wrong: %o", async (error, message) => {
    getUser.mockResolvedValue({ data: { user: withPassword } });
    signInWithPassword.mockResolvedValue({ error });
    const result = await updatePassword({}, form({ current_password: "old", password: "trivia2026", confirm: "trivia2026" }));
    expect(result.error).toContain(message);
    expect(updateUser).not.toHaveBeenCalled();
  });
});
