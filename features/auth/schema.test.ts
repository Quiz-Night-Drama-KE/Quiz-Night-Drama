import { describe, expect, it } from "vitest";
import { fieldErrors, signInSchema, signUpSchema } from "./schema";

const errorsFor = (schema: typeof signInSchema | typeof signUpSchema, input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? {} : fieldErrors(result.error);
};

describe("auth schemas", () => {
  it("asks for an email, then for a valid one", () => {
    expect(errorsFor(signInSchema, { email: " ", password: "x" })).toEqual({ email: "Enter your email address." });
    expect(errorsFor(signInSchema, { email: "host@", password: "x" })).toEqual({ email: "Enter an email address like name@example.com." });
  });

  it("accepts any password when signing in", () => {
    expect(errorsFor(signInSchema, { email: "host@example.com", password: "short" })).toEqual({});
    expect(errorsFor(signInSchema, { email: "host@example.com", password: "" })).toEqual({ password: "Enter your password." });
  });

  it("needs 8+ characters with a letter and a number for a new password", () => {
    const rule = "Use at least 8 characters, with a letter and a number.";
    expect(errorsFor(signUpSchema, { email: "host@example.com", password: "abcdefgh" })).toEqual({ password: rule });
    expect(errorsFor(signUpSchema, { email: "host@example.com", password: "abc1234" })).toEqual({ password: rule });
    expect(errorsFor(signUpSchema, { email: "host@example.com", password: "abcdefg1" })).toEqual({});
  });

  it("trims the email", () => {
    const result = signInSchema.safeParse({ email: "  host@example.com ", password: "x" });
    expect(result.success && result.data.email).toBe("host@example.com");
  });
});
