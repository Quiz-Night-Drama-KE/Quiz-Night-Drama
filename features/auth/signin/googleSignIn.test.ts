// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const signInWithOAuth = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { signInWithOAuth } }) }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: "localhost:3000", "x-forwarded-proto": "http" }),
  cookies: async () => ({ delete: vi.fn(), set: vi.fn(), has: () => false }),
}));
const redirect = vi.fn((url: string) => {
  throw new Error(`redirect:${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

const { signInWithGoogle } = await import("../actions");

describe("signInWithGoogle", () => {
  beforeEach(() => {
    signInWithOAuth.mockReset().mockResolvedValue({ data: { url: "https://accounts.google.com/o/oauth2" }, error: null });
    redirect.mockClear();
  });

  it("always asks Google to show its account chooser, so a signed-in browser doesn't pick an account silently", async () => {
    await expect(signInWithGoogle()).rejects.toThrow("redirect:https://accounts.google.com/o/oauth2");
    expect(signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "google", options: expect.objectContaining({ queryParams: { prompt: "select_account" } }) }),
    );
  });
});
