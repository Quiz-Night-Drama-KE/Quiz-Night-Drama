import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

/** Follows the redirect rules the way Next matches them: an exact path, or `:path*` for anything under it. */
async function destinationOf(pathname: string): Promise<{ to: string; permanent: boolean } | null> {
  for (const rule of (await nextConfig.redirects?.()) ?? []) {
    if (rule.source.endsWith("/:path*")) {
      const base = rule.source.slice(0, -"/:path*".length);
      if (pathname.startsWith(`${base}/`)) return { to: rule.destination.replace(":path*", pathname.slice(base.length + 1)), permanent: rule.permanent === true };
    } else if (rule.source === pathname) {
      return { to: rule.destination, permanent: rule.permanent === true };
    }
  }
  return null;
}

describe("old addresses", () => {
  it.each([
    ["/plan", "/nights"],
    ["/plan/abc", "/nights/abc"],
    ["/past-quizzes", "/nights"],
    ["/past-quizzes/abc", "/nights/abc"],
    ["/library", "/nights"],
    ["/library/abc", "/nights/abc"],
    ["/quizzes", "/nights"],
    ["/quizzes/abc", "/nights/abc"],
    ["/live", "/nights"],
  ])("sends %s permanently to %s", async (from, to) => {
    expect(await destinationOf(from)).toEqual({ to, permanent: true });
  });

  it("leaves today's sections and the live host console alone", async () => {
    for (const path of ["/nights", "/nights/abc", "/questions", "/venues", "/live/game"]) {
      expect(await destinationOf(path)).toBeNull();
    }
  });

  it("has a page for every new section, and none left at the old addresses", () => {
    for (const page of ["nights/page.tsx", "nights/[nightId]/page.tsx", "questions/page.tsx", "venues/page.tsx", "live/game/page.tsx"]) {
      expect(existsSync(`app/(app)/${page}`)).toBe(true);
    }
    for (const page of ["plan", "past-quizzes", "live/page.tsx"]) {
      expect(existsSync(`app/(app)/${page}`)).toBe(false);
    }
  });
});

describe("client cache", () => {
  it("keeps visited pages for 5 minutes, so going back and forth doesn't refetch", () => {
    expect(nextConfig.experimental?.staleTimes?.dynamic).toBe(300);
  });
});
