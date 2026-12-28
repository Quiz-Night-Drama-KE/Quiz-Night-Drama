import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export type Host = {
  supabase: SupabaseServerClient;
  userId: string;
  email: string | undefined;
  orgId: string;
  role: "owner" | "admin";
  orgIds: string[];
};

export const ACTIVE_ORG_COOKIE = "tn_org";

const MEMBERSHIP_RETRIES = 2;
const RETRY_DELAY_MS = 250;

export const getHost = cache(async (): Promise<Host | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;

  const findMemberships = () => supabase.from("organization_members").select("org_id, role").eq("user_id", data.claims.sub).order("created_at");
  let { data: memberships, error } = await findMemberships();
  // fact: Supabase's API schema cache can briefly lag right after a migration.
  for (let attempt = 1; error && attempt <= MEMBERSHIP_RETRIES; attempt++) {
    if (!error.code) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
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

export async function orgIdOfNight(supabase: SupabaseServerClient, nightId: string): Promise<string | null> {
  const { data } = await supabase.from("nights").select("org_id").eq("id", nightId).maybeSingle();
  return data?.org_id ?? null;
}
