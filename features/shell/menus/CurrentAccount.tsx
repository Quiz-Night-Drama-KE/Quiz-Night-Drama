import { connection } from "next/server";
import { listMyOrganizations } from "@/features/organizations/queries";
import { getHost } from "@/lib/auth/host";
import { AccountMenu } from "./AccountMenu";

export async function CurrentAccount() {
  await connection();
  const host = await getHost();
  if (!host?.email) return null;
  const [organizations, { data: claims }] = await Promise.all([listMyOrganizations(host), host.supabase.auth.getClaims()]);
  const organization = organizations.find((entry) => entry.id === host.orgId);
  const displayName = claims?.claims.user_metadata?.display_name;
  return <AccountMenu userId={host.userId} email={host.email} name={typeof displayName === "string" ? displayName : undefined} organizationName={organization?.name} role={host.role} organizations={organizations} activeOrgId={host.orgId} />;
}
