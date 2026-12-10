import type { MetadataRoute } from "next";
import { publicSitemap } from "@/lib/site/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicSitemap(new Date());
}
