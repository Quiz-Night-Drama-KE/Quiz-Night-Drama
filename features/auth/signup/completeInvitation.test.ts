// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const updateUser = vi.fn();
const getClaims = vi.fn();
const rpc = vi.fn();
const leaked = vi.hoisted(() => ({ isLeakedPassword: vi.fn(async (_password: string) => false) }));
vi.mock("@/lib/auth/leakedPassword", () => ({ ...leaked, LEAKED_PASSWORD_MESSAGE: "in a data leak" }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/host", () => ({ ACTIVE_ORG_COOKIE: "org" }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { updateUser, getClaims }, rpc }) }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: vi.fn() }) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

const { completeInvitation } = await import("./welcomeActions");

function form(): FormData {
  const data = new FormData();
  data.set("name", "Sam");
  data.set("password", "trivia2026");
  data.set("invitation", "3f1c2a4e-5b6d-4e7f-8a9b-0c1d2e3f4a5b");
  return data;
}

describe("completeInvitation", () => {
  beforeEach(() => {
    getClaims.mockReset().mockResolvedValue({ data: { claims: { sub: "user" } } });
    updateUser.mockReset().mockResolvedValue({ error: null });
    rpc.mockReset().mockResolvedValue({ data: "org-1", error: null });
  });

  it("refuses a leaked password before saving anything or joining", async () => {
    leaked.isLeakedPassword.mockResolvedValueOnce(true);
    expect(await completeInvitation({}, form())).toEqual({ errors: { password: "in a data leak" } });
    expect(updateUser).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("joins with a password that hasn't leaked", async () => {
    await expect(completeInvitation({}, form())).rejects.toThrow("redirect:");
    expect(updateUser).toHaveBeenCalledWith({ password: "trivia2026", data: { display_name: "Sam" } });
  });
});
