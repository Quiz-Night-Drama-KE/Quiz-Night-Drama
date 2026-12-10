import type { MetadataRoute } from "next";
import { PUBLIC_PATHS, SITE_URL } from "@/lib/site/seo";

/** Lists the public pages; everything behind sign-in, the venue screen and the API stays out of search. */
export default function robots(): MetadataRoute.Robots {
  return {
    // "/$" is the home page alone: a bare "/" would allow every path.
    rules: { userAgent: "*", allow: PUBLIC_PATHS.map((path) => (path === "/" ? "/$" : path)), disallow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
