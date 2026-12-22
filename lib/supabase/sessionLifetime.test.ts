import { describe, expect, it } from "vitest";
import { withSessionLifetime } from "./sessionLifetime";

describe("withSessionLifetime", () => {
  it("keeps the lifetime when the host stays signed in", () => {
    expect(withSessionLifetime({ path: "/", maxAge: 400 }, false)).toEqual({ path: "/", maxAge: 400 });
  });

  it("drops the lifetime so the cookie ends with the browser", () => {
    expect(withSessionLifetime({ path: "/", maxAge: 400, expires: new Date(0), sameSite: "lax" }, true)).toEqual({ path: "/", sameSite: "lax" });
  });

  it("still lets Supabase clear a cookie on sign-out (maxAge 0 becomes a session cookie with an empty value)", () => {
    expect(withSessionLifetime({ maxAge: 0 }, true)).toEqual({});
  });
});
