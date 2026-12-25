import { describe, expect, it } from "vitest";
import { HOME_PATH, isPublicPath } from "./routes";

describe("isPublicPath", () => {
  it("lets signed-out visitors reach the sign-in pages, the auth callback and the player pages", () => {
    for (const path of ["/login", "/signup", "/forgot-password", "/auth/callback", "/join", "/play", "/api/play/state", "/privacy", "/terms", "/cookies"]) {
      expect(isPublicPath(path)).toBe(true);
    }
  });

  it("lets anyone see the landing page, and only the landing page, at the root", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/nights")).toBe(false);
  });

  it("lets crawlers and link previews fetch the SEO files", () => {
    for (const path of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/opengraph-image"]) {
      expect(isPublicPath(path)).toBe(true);
    }
    expect(isPublicPath("/robots.txt/extra")).toBe(false);
  });

  it("protects the app and the reset-password page", () => {
    for (const path of ["/nights", "/questions", "/live/game", "/reset-password"]) {
      expect(isPublicPath(path)).toBe(false);
    }
  });

  it("doesn't match paths that only start with the same letters", () => {
    expect(isPublicPath("/login-help")).toBe(false);
    expect(isPublicPath("/authors")).toBe(false);
  });
});

describe("HOME_PATH", () => {
  it("lands signed-in hosts on Nights", () => {
    expect(HOME_PATH).toBe("/nights");
  });
});
