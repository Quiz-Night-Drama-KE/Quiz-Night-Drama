import "server-only";

import { cookies } from "next/headers";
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
  /** Every organization the host belongs to, for the switcher. */
  orgIds: string[];
};

/** Remembers which organization a member of several is working in. Always checked against real memberships. */
export const ACTIVE_ORG_COOKIE = "tn_org";

/**
 * The signed-in host and the organization they're working in, or null when signed out
 * or not in any organization yet (an invited person before they accept). Cached per request.
 * Uses the organization chosen in the switcher when they're still a member, otherwise the earliest joined.
 */
export const getHost = cache(async (): Promise<Host | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;

  const findMemberships = () => supabase.from("organization_members").select("org_id, role").eq("user_id", data.claims.sub).order("created_at");
  let { data: memberships, error } = await findMemberships();
  if (error) {
    // Retry once: right after a migration the API's schema cache can briefly lag behind.
    ({ data: memberships, error } = await findMemberships());
  }
  if (error) {
    console.error("Couldn't load the user's organization", error.code, error.message);
    return null;
  }
  const chosen = (await cookies()).get(ACTIVE_ORG_COOKIE)?.value;
  const membership = memberships?.find((entry) => entry.org_id === chosen) ?? memberships?.[0];
  if (!membership) return null;
  return {
    supabase,
    userId: data.claims.sub,
    email: data.claims.email,
    orgId: membership.org_id,
    role: membership.role as Host["role"],
    orgIds: memberships!.map((entry) => entry.org_id),
  };
});

/** The organization a night belongs to (RLS returns nothing for other organizations' nights). */
export async function orgIdOfNight(supabase: SupabaseServerClient, nightId: string): Promise<string | null> {
  const { data } = await supabase.from("nights").select("org_id").eq("id", nightId).maybeSingle();
  return data?.org_id ?? null;
}
