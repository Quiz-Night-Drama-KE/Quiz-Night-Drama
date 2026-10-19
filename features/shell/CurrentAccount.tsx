import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import { AccountMenu } from "./AccountMenu";

export async function CurrentAccount() {
  await connection();
  const host = await getHost();
  if (!host?.email) return null;
  const [{ data: organization }, { data: claims }] = await Promise.all([
    host.supabase.from("organizations").select("name").eq("id", host.orgId).maybeSingle(),
    host.supabase.auth.getClaims(),
  ]);
  const displayName = claims?.claims.user_metadata?.display_name;
  return <AccountMenu email={host.email} name={typeof displayName === "string" ? displayName : undefined} organizationName={organization?.name} role={host.role} />;
}
