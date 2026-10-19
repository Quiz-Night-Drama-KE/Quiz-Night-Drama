import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export type Host = {
  supabase: SupabaseServerClient;
  userId: string;
  email: string | undefined;
  /** The organization the host is working in. RLS limits every table to the host's organizations. */
  orgId: string;
  role: "owner" | "admin" | "host";
};

/**
 * The signed-in host and their organization, or null when signed out.
 * Cached per request. Every host belongs to at least one organization (a sign-up
 * trigger creates one); with several, the earliest joined is used until an
 * organization switcher exists.
 */
export const getHost = cache(async (): Promise<Host | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;

  const findMembership = () =>
    supabase.from("organization_members").select("org_id, role").eq("user_id", data.claims.sub).order("created_at").limit(1).maybeSingle();
  let { data: membership, error } = await findMembership();
  if (error) {
    // Retry once: right after a migration the API's schema cache can briefly lag behind.
    ({ data: membership, error } = await findMembership());
  }
  if (error) {
    console.error("Couldn't load the user's organization", error.code, error.message);
    return null;
  }
  if (!membership) {
    console.error("Signed-in user has no organization", data.claims.sub);
    return null;
  }
  return { supabase, userId: data.claims.sub, email: data.claims.email, orgId: membership.org_id, role: membership.role as Host["role"] };
});

/** The organization a night belongs to (RLS returns nothing for other organizations' nights). */
export async function orgIdOfNight(supabase: SupabaseServerClient, nightId: string): Promise<string | null> {
  const { data } = await supabase.from("nights").select("org_id").eq("id", nightId).maybeSingle();
  return data?.org_id ?? null;
}
