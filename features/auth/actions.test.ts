import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookieStore: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  auth: {
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    getClaims: vi.fn(),
    updateUser: vi.fn(),
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
  },
  headers: new Headers({ origin: "https://preview.example" }),
  signUpOpen: true,
}));

const leaked = vi.hoisted(() => ({ isLeakedPassword: vi.fn(async (_password: string) => false) }));
vi.mock("@/lib/auth/leakedPassword", () => ({ ...leaked, LEAKED_PASSWORD_MESSAGE: "in a data leak" }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => mocks.cookieStore, headers: async () => mocks.headers }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: mocks.auth }) }));
vi.mock("@/lib/auth/signUp", () => ({
  get SIGN_UP_OPEN() {
    return mocks.signUpOpen;
  },
}));

const { signIn, signUp, requestPasswordReset, updatePassword, signInWithGoogle, signOut } = await import("./actions");

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

afterEach(() => vi.mocked(console.error).mockClear());

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.signUpOpen = true;
  mocks.headers = new Headers({ origin: "https://preview.example" });
  mocks.auth.signInWithPassword.mockResolvedValue({ error: null });
  mocks.auth.signUp.mockResolvedValue({ error: null });
  mocks.auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  mocks.auth.getClaims.mockResolvedValue({ data: { claims: {} } });
  mocks.auth.updateUser.mockResolvedValue({ error: null });
  mocks.auth.signInWithOAuth.mockResolvedValue({ data: { url: "https://google.example/auth" }, error: null });
});

afterEach(() => {
  vi.mocked(console.error).mockClear();
});

describe("signIn", () => {
  it("returns a message per field for bad input without calling Supabase", async () => {
    const result = await signIn({}, form({ email: "nope", password: "" }));
    expect(result.errors).toMatchObject({ email: expect.any(String), password: expect.any(String) });
    expect(result.email).toBe("nope");
    expect(mocks.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("signs in and goes home, trimming the email", async () => {
    await expect(signIn({}, form({ email: " a@b.co ", password: "pw", remember: "on" }))).rejects.toThrow(/REDIRECT/);
    expect(mocks.auth.signInWithPassword).toHaveBeenCalledWith(expect.objectContaining({ email: "a@b.co", password: "pw" }));
    expect(mocks.cookieStore.delete).toHaveBeenCalled();
  });

  it("makes the session end with the browser unless 'keep me signed in' is ticked", async () => {
    await expect(signIn({}, form({ email: "a@b.co", password: "pw" }))).rejects.toThrow(/REDIRECT/);
    expect(mocks.cookieStore.set).toHaveBeenCalledWith(expect.any(String), "1", expect.anything());
  });

  it.each([
    ["captcha_failed", "I am human"],
    ["email_not_confirmed", "Confirm your email"],
    ["invalid_credentials", "don’t match"],
  ])("explains %s without revealing more", async (code, message) => {
    mocks.auth.signInWithPassword.mockResolvedValue({ error: { code, message: "raw" } });
    const result = await signIn({}, form({ email: "a@b.co", password: "pw" }));
    expect(result.errors?.form).toContain(message);
    expect(result.email).toBe("a@b.co");
  });
});

describe("signUp", () => {
  const valid = { name: "Sam", organization: "Quiz Co", email: "s@q.co", password: "abcdefg1" };

  it("refuses a leaked password before creating the account", async () => {
    leaked.isLeakedPassword.mockResolvedValueOnce(true);
    const result = await signUp({}, form(valid));
    expect(result).toEqual({ errors: { password: "in a data leak" }, email: "s@q.co" });
    expect(mocks.auth.signUp).not.toHaveBeenCalled();
  });

  it("is closed by invitation when sign-up is off", async () => {
    mocks.signUpOpen = false;
    expect((await signUp({}, form(valid))).errors?.form).toContain("by invitation");
    expect(mocks.auth.signUp).not.toHaveBeenCalled();
  });

  it("rejects a weak password and a missing name", async () => {
    const result = await signUp({}, form({ ...valid, name: "", password: "short" }));
    expect(result.errors).toMatchObject({ name: expect.any(String), password: expect.any(String) });
    expect(mocks.auth.signUp).not.toHaveBeenCalled();
  });

  it("creates the account with the organization name and the request's origin", async () => {
    expect(await signUp({}, form(valid))).toEqual({ done: true, email: "s@q.co" });
    expect(mocks.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          emailRedirectTo: "https://preview.example/auth/callback",
          data: { display_name: "Sam", organization_name: "Quiz Co" },
        }),
      }),
    );
  });

  it("falls back to the host header when there's no origin", async () => {
    mocks.headers = new Headers({ host: "localhost:3000" });
    await signUp({}, form(valid));
    expect(mocks.auth.signUp.mock.calls[0][0].options.emailRedirectTo).toBe("http://localhost:3000/auth/callback");
  });

  it("maps failures and never logs the email", async () => {
    mocks.auth.signUp.mockResolvedValue({ error: { status: 429, code: "over_email_send_rate_limit", message: "for s@q.co" } });
    expect((await signUp({}, form(valid))).errors?.form).toContain("Too many");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("s@q.co");
  });
});

describe("requestPasswordReset", () => {
  it("validates the email", async () => {
    expect((await requestPasswordReset({}, form({ email: "x" }))).errors?.email).toBeTruthy();
  });

  it("shows the same result whether or not the account exists", async () => {
    expect(await requestPasswordReset({}, form({ email: "a@b.co" }))).toEqual({ done: true, email: "a@b.co" });
    mocks.auth.resetPasswordForEmail.mockResolvedValue({ error: { code: "user_not_found", message: "x" } });
    expect(await requestPasswordReset({}, form({ email: "a@b.co" }))).toEqual({ done: true, email: "a@b.co" });
  });

  it("surfaces captcha and rate-limit problems", async () => {
    mocks.auth.resetPasswordForEmail.mockResolvedValueOnce({ error: { code: "captcha_failed", message: "x" } });
    expect((await requestPasswordReset({}, form({ email: "a@b.co" }))).errors?.form).toContain("I am human");
    mocks.auth.resetPasswordForEmail.mockResolvedValueOnce({ error: { status: 429, message: "x" } });
    expect((await requestPasswordReset({}, form({ email: "a@b.co" }))).errors?.form).toContain("Too many");
  });
});

describe("updatePassword", () => {
  it("applies the password rules", async () => {
    expect((await updatePassword({}, form({ password: "12345678" }))).errors?.password).toBeTruthy();
  });

  it("needs a live reset session", async () => {
    mocks.auth.getClaims.mockResolvedValue({ data: null });
    expect((await updatePassword({}, form({ password: "abcdefg1" }))).errors?.form).toContain("expired");
    expect(mocks.auth.updateUser).not.toHaveBeenCalled();
  });

  it("explains reusing the current password and other failures", async () => {
    mocks.auth.updateUser.mockResolvedValueOnce({ error: { code: "same_password", message: "x" } });
    expect((await updatePassword({}, form({ password: "abcdefg1" }))).errors?.password).toContain("current password");
    mocks.auth.updateUser.mockResolvedValueOnce({ error: { code: "other", message: "x" } });
    expect((await updatePassword({}, form({ password: "abcdefg1" }))).errors?.form).toContain("couldn’t be changed");
  });

  it("changes the password and goes home", async () => {
    await expect(updatePassword({}, form({ password: "abcdefg1" }))).rejects.toThrow(/REDIRECT/);
    expect(mocks.auth.updateUser).toHaveBeenCalledWith({ password: "abcdefg1" });
  });
});

describe("signInWithGoogle and signOut", () => {
  it("sends the browser to Google, always asking which account", async () => {
    await expect(signInWithGoogle()).rejects.toThrow("REDIRECT:https://google.example/auth");
    expect(mocks.auth.signInWithOAuth.mock.calls[0][0].options.queryParams).toEqual({ prompt: "select_account" });
  });

  it("returns to the login page with an error when Google fails", async () => {
    mocks.auth.signInWithOAuth.mockResolvedValue({ data: { url: null }, error: null });
    await expect(signInWithGoogle()).rejects.toThrow("REDIRECT:/login?error=google");
  });

  it("signs out, clears the session-only cookie and goes to /login", async () => {
    await expect(signOut()).rejects.toThrow("REDIRECT:/login");
    expect(mocks.auth.signOut).toHaveBeenCalled();
    expect(mocks.cookieStore.delete).toHaveBeenCalled();
  });
});
