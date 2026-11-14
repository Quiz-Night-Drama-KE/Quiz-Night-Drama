import { describe, expect, it } from "vitest";
import { signUpErrorMessage } from "./signUpErrors";

describe("signUpErrorMessage", () => {
  it("explains when the confirmation email couldn't be sent", () => {
    expect(signUpErrorMessage({ status: 500, message: "Error sending confirmation email" })).toContain("couldn’t send the confirmation email");
  });

  it("asks for the hCaptcha check when Supabase rejects the token", () => {
    expect(signUpErrorMessage({ status: 400, code: "captcha_failed", message: "captcha protection: request disallowed" })).toBe("Complete the “I am human” check, then try again.");
  });

  it("explains rate limits and weak passwords, and falls back for anything else", () => {
    expect(signUpErrorMessage({ status: 429, message: "x" })).toContain("Too many sign-ups");
    expect(signUpErrorMessage({ code: "weak_password", message: "x" })).toBe("Choose a stronger password.");
    expect(signUpErrorMessage({ status: 500, message: "Database error" })).toBe("Your account couldn’t be created. Try again in a minute.");
  });
});
