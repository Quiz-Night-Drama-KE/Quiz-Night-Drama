import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/seo";

/**
 * Crawlers may follow links anywhere except the API: pages that aren't public send
 * "X-Robots-Tag: noindex" (see proxy.ts), and a crawler must be allowed in to read it.
 * Listing private paths here would only tell attackers where to look.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
