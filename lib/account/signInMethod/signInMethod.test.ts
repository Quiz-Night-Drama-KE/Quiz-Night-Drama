import { describe, expect, it } from "vitest";
import { hasPassword, usesGoogle } from "../signInMethod/signInMethod";

const identity = (provider: string) => ({ provider }) as never;

describe("hasPassword", () => {
  it("is true for email sign-ups and for Google accounts that have set one", () => {
    expect(hasPassword({ identities: [identity("email")], app_metadata: {} })).toBe(true);
    expect(hasPassword({ identities: [identity("google")], app_metadata: { has_password: true } })).toBe(true);
  });

  it("is false for a Google-only account, or no user", () => {
    expect(hasPassword({ identities: [identity("google")], app_metadata: {} })).toBe(false);
    expect(hasPassword(null)).toBe(false);
  });
});

describe("usesGoogle", () => {
  it("spots a Google identity", () => {
    expect(usesGoogle({ identities: [identity("google"), identity("email")] })).toBe(true);
    expect(usesGoogle({ identities: [identity("email")] })).toBe(false);
  });
});
