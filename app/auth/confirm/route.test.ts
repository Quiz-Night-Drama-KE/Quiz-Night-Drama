// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
const refreshSession = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { verifyOtp, refreshSession } }) }));

const { GET } = await import("./route");

const confirm = (query: string) => GET(new NextRequest(`http://localhost:3000/auth/confirm?${query}`));

describe("GET /auth/confirm", () => {
  beforeEach(() => {
    verifyOtp.mockReset();
    refreshSession.mockReset().mockResolvedValue({ data: {}, error: null });
  });

  it("after the first of two email-change links, returns to Account settings saying one step is left", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { email: "old@example.com", new_email: "new@example.com" } }, error: null });
    const response = await confirm("token_hash=abc&type=email_change&next=/account");
    expect(response.headers.get("location")).toBe("http://localhost:3000/account?email_change=half");
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it("after the last email-change link, returns to Account settings saying it's done", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { email: "new@example.com" } }, error: null });
    const response = await confirm("token_hash=abc&type=email_change&next=/account");
    expect(response.headers.get("location")).toBe("http://localhost:3000/account?email_change=done");
    // So the menu and the Change email check see the new address straight away.
    expect(refreshSession).toHaveBeenCalled();
  });

  it("sends other links straight on", async () => {
    verifyOtp.mockResolvedValue({ data: { user: {} }, error: null });
    const response = await confirm("token_hash=abc&type=recovery&next=/reset-password");
    expect(response.headers.get("location")).toBe("http://localhost:3000/reset-password");
  });

  it("sends a link with an unknown or missing type to the login page without verifying it", async () => {
    for (const query of ["token_hash=abc&type=magiclink", "token_hash=abc&type=nonsense", "token_hash=abc"]) {
      const response = await confirm(query);
      expect(response.headers.get("location")).toBe("http://localhost:3000/login?error=callback");
    }
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("sends a bad or used link to the login page", async () => {
    verifyOtp.mockResolvedValue({ data: { user: null }, error: { message: "expired" } });
    const response = await confirm("token_hash=abc&type=email_change&next=/account");
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?error=callback");
  });
});
