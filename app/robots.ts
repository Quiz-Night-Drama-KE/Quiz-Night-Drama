import type { MetadataRoute } from "next";
import { PUBLIC_PATHS, SITE_URL } from "@/lib/site/seo";

/** Lists the public pages; everything behind sign-in, the venue screen and the API stays out of search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: [...PUBLIC_PATHS], disallow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
