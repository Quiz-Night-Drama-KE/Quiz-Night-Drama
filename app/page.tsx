import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HOME_PATH } from "@/features/auth/routes";
import { LandingPage } from "@/features/landing/LandingPage";
import { publicPageMetadata } from "@/lib/site/seo";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = publicPageMetadata("Join a game – Quiz Night Drama", "/");

/** Signed-in hosts go straight to their nights; everyone else gets the landing page. */
export default async function RootPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data) {
    redirect(HOME_PATH);
  }
  return <LandingPage />;
}
