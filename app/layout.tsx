import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Atkinson_Hyperlegible, Bricolage_Grotesque, Montserrat } from "next/font/google";
import { ServiceWorker } from "@/components/ServiceWorker";
import { PRODUCT_NAME } from "@/lib/site/contact";
import { SITE_DESCRIPTION, SITE_URL, siteJsonLd } from "@/lib/site/seo";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible({
  variable: "--font-atkinson-hyperlegible",
  weight: ["400", "700"],
  subsets: ["latin"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  weight: ["600", "800"],
  subsets: ["latin"],
});

// The client logo's lettering: "Quiz" semibold, "Night" extra light, "DRAMA" medium.
const montserrat = Montserrat({
  variable: "--font-montserrat",
  weight: ["200", "500", "600"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: PRODUCT_NAME,
  description: SITE_DESCRIPTION,
  robots: { index: true, follow: true, "max-image-preview": "large" },
  openGraph: { type: "website", siteName: PRODUCT_NAME, title: PRODUCT_NAME, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image" },
  alternates: { types: { "text/plain": "/llms.txt" } },
  appleWebApp: { capable: true, title: "Quiz Night Drama", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#1f20aa", viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page renders per request, so its scripts carry that request's CSP nonce.
  await connection();
  return (
    <html
      lang="en"
      className={`${atkinson.variable} ${bricolage.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        <script
          type="application/ld+json"
          // JSON-LD is data, not code: built from constants, with "<" escaped so it can't close the tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd()).replace(/</g, "\\u003c") }}
        />
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
