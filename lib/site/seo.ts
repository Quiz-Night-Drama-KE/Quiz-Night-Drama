import type { Metadata, MetadataRoute } from "next";
import { PRODUCT_NAME } from "./contact";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://quiz-night-drama.vercel.app").replace(/\/$/, "");

export const SITE_DESCRIPTION =
  "Run quiz nights from one app: plan rounds and questions, show the game on the venue screen, and let teams join with a PIN and answer on their phones.";

export const PUBLIC_PATHS = ["/", "/login", "/join", "/privacy", "/terms", "/cookies"] as const;

export function isIndexablePath(pathname: string): boolean {
  return (PUBLIC_PATHS as readonly string[]).includes(pathname);
}

export function publicSitemap(lastModified: Date): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}`, lastModified }));
}

export function siteJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: PRODUCT_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/icons/icon-512.png`,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: PRODUCT_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
    ],
  };
}

export function publicPageMetadata(title: string, path: (typeof PUBLIC_PATHS)[number]): Metadata {
  return {
    title,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: PRODUCT_NAME, title, description: SITE_DESCRIPTION, url: path },
  };
}
