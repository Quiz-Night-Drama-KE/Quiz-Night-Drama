import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Atkinson_Hyperlegible, Bagel_Fat_One, Bricolage_Grotesque } from "next/font/google";
import { ServiceWorker } from "@/components/ServiceWorker";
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

const bagel = Bagel_Fat_One({
  variable: "--font-bagel-fat-one",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Quiz Night Drama",
  description: "Plan and run quiz nights.",
  appleWebApp: { capable: true, title: "Quiz Night Drama", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#1f20aa" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page renders per request, so its scripts carry that request's CSP nonce.
  await connection();
  return (
    <html
      lang="en"
      className={`${atkinson.variable} ${bricolage.variable} ${bagel.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
