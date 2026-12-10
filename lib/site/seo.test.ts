import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { PUBLIC_PATHS, publicSitemap, SITE_DESCRIPTION, SITE_URL, siteJsonLd } from "./seo";

describe("site SEO", () => {
  it("keeps the description at search-result length", () => {
    expect(SITE_DESCRIPTION.length).toBeGreaterThanOrEqual(140);
    expect(SITE_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });

  it("lists every public page in the sitemap with an absolute URL and lastmod", () => {
    const lastModified = new Date("2026-12-10");
    const entries = publicSitemap(lastModified);
    expect(entries.map((entry) => entry.url)).toEqual(PUBLIC_PATHS.map((path) => `${SITE_URL}${path}`));
    expect(entries.every((entry) => entry.lastModified === lastModified)).toBe(true);
  });

  it("lets crawlers reach only the public pages and points them at the sitemap", () => {
    const rules = robots();
    expect(rules.rules).toEqual({ userAgent: "*", allow: ["/$", "/login", "/signup", "/join", "/privacy", "/terms"], disallow: "/" });
    expect(rules.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it("links the WebSite to the Organization and carries no contact details", () => {
    const json = JSON.stringify(siteJsonLd());
    expect(json).toContain(`"publisher":{"@id":"${SITE_URL}/#organization"}`);
    expect(json).not.toMatch(/@gmail|email|telephone|\+254/);
  });
});
