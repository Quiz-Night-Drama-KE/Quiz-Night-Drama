import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/auth/routes";
import { LandingPage } from "@/features/landing/LandingPage";
import { publicPageMetadata } from "@/lib/site/seo";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = publicPageMetadata("Join a game – Quiz Night Drama", "/");

export default async function RootPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data) {
    redirect(HOME_PATH);
  }
  return <LandingPage />;
}
