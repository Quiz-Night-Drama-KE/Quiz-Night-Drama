import { describe, expect, it } from "vitest";
import { isExpectedSignInError, signInErrorMessage } from "./signInErrors";

describe("signInErrorMessage", () => {
  it("blames the email and password only when Supabase says they're wrong", () => {
    expect(signInErrorMessage({ status: 400, code: "invalid_credentials" })).toContain("don’t match an account");
  });

  it.each([
    ["an address over its limit", { status: 429, code: "over_request_rate_limit" }, "Too many login attempts"],
    ["Supabase being down", { status: 503 }, "isn’t working right now"],
    ["a dropped connection", { status: 0 }, "isn’t working right now"],
    ["a code we don't know", { status: 400, code: "something_new" }, "isn’t working right now"],
  ])("doesn't blame the password for %s", (_name, error, expected) => {
    expect(signInErrorMessage(error)).toContain(expected);
    expect(signInErrorMessage(error)).not.toContain("don’t match");
    expect(isExpectedSignInError(error)).toBe(false);
  });

  it("asks for the human check, or for the email to be confirmed", () => {
    expect(signInErrorMessage({ status: 400, code: "captcha_failed" })).toContain("I am human");
    expect(signInErrorMessage({ status: 400, code: "email_not_confirmed" })).toContain("Confirm your email");
  });
});
