// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { verifyOtp } }) }));

const { GET } = await import("./route");

const confirm = (query: string) => GET(new NextRequest(`http://localhost:3000/auth/confirm?${query}`));

describe("GET /auth/confirm", () => {
  beforeEach(() => verifyOtp.mockReset());

  it("after the first of two email-change links, returns to Account settings saying one step is left", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { email: "old@example.com", new_email: "new@example.com" } }, error: null });
    const response = await confirm("token_hash=abc&type=email_change&next=/account");
    expect(response.headers.get("location")).toBe("http://localhost:3000/account?email_change=half");
  });

  it("after the last email-change link, returns to Account settings saying it's done", async () => {
    verifyOtp.mockResolvedValue({ data: { user: { email: "new@example.com" } }, error: null });
    const response = await confirm("token_hash=abc&type=email_change&next=/account");
    expect(response.headers.get("location")).toBe("http://localhost:3000/account?email_change=done");
  });

  it("sends other links straight on", async () => {
    verifyOtp.mockResolvedValue({ data: { user: {} }, error: null });
    const response = await confirm("token_hash=abc&type=recovery&next=/reset-password");
    expect(response.headers.get("location")).toBe("http://localhost:3000/reset-password");
  });

  it("sends a bad or used link to the login page", async () => {
    verifyOtp.mockResolvedValue({ data: { user: null }, error: { message: "expired" } });
    const response = await confirm("token_hash=abc&type=email_change&next=/account");
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?error=callback");
  });
});
