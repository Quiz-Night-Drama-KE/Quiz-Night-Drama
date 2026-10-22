import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "./safeRedirect";

describe("safeRedirectPath", () => {
  it("keeps ordinary paths on this site", () => {
    expect(safeRedirectPath("/welcome", "/library")).toBe("/welcome");
    expect(safeRedirectPath("/account?tab=security", "/library")).toBe("/account?tab=security");
  });

  it("falls back for anything that could leave the site", () => {
    for (const next of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "/\\/evil.example", "javascript:alert(1)", "/\u0000x", "/\tevil"]) {
      expect(safeRedirectPath(next, "/library")).toBe("/library");
    }
  });
});
