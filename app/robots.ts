import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/seo";

// fact: Crawlers must be let in to read X-Robots-Tag: noindex, and private paths listed here would be advertised.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
