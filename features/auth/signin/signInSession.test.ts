// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const signInWithPassword = vi.fn();
const createClient = vi.fn(async (_options?: { sessionOnly?: boolean }) => ({ auth: { signInWithPassword } }));
vi.mock("@/lib/supabase/server", () => ({ createClient: (options?: { sessionOnly?: boolean }) => createClient(options) }));
const cookieStore = { set: vi.fn(), delete: vi.fn(), has: () => false };
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => cookieStore }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));

const { signIn, signUp } = await import("../actions");

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("signIn and Keep me signed in", () => {
  beforeEach(() => {
    signInWithPassword.mockReset().mockResolvedValue({ error: null });
    createClient.mockClear();
    cookieStore.set.mockClear();
    cookieStore.delete.mockClear();
  });

  it("keeps the host signed in when the box is ticked", async () => {
    await expect(signIn({}, form({ email: "host@example.com", password: "Password123", remember: "on" }))).rejects.toThrow("redirect:");
    expect(createClient).toHaveBeenCalledWith({ sessionOnly: false });
    expect(cookieStore.delete).toHaveBeenCalledWith("qnd-session-only");
  });

  it("ends the session with the browser when the box is unticked", async () => {
    await expect(signIn({}, form({ email: "host@example.com", password: "Password123" }))).rejects.toThrow("redirect:");
    expect(createClient).toHaveBeenCalledWith({ sessionOnly: true });
    expect(cookieStore.set).toHaveBeenCalledWith("qnd-session-only", "1", expect.objectContaining({ httpOnly: true, path: "/" }));
    expect(cookieStore.set.mock.calls[0][2]).not.toHaveProperty("maxAge");
  });
});

describe("signUp while sign-up is invite-only", () => {
  it("refuses without creating an account", async () => {
    const result = await signUp({}, form({ name: "Alex", organization: "Quiz Co", email: "new@example.com", password: "Password123" }));
    expect(result.errors?.form).toBe("New accounts are by invitation for now. Ask for a demo on WhatsApp.");
    expect(createClient).not.toHaveBeenCalled();
  });
});
