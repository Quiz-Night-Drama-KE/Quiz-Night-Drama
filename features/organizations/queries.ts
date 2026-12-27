import "server-only";

import { isRole } from "@/lib/account/identity/identity";
import type { Host } from "@/lib/auth/host";
import type { OrganizationChoice, PendingInvitation } from "./types";

export type { OrganizationChoice, PendingInvitation } from "./types";



/** Every organization the host belongs to, for the switcher. */
export async function listMyOrganizations(host: Host): Promise<OrganizationChoice[]> {
  const { data } = await host.supabase
    .from("organization_members")
    .select("role, organizations(id, name)")
    .eq("user_id", host.userId)
    .order("created_at");
  return (data ?? []).flatMap((row) => (row.organizations && isRole(row.role) ? [{ id: row.organizations.id, name: row.organizations.name, role: row.role }] : []));
}

/** Invitations waiting for the signed-in person (matched by email). */
export async function listMyInvitations(supabase: Host["supabase"]): Promise<PendingInvitation[]> {
  const { data, error } = await supabase.rpc("my_invitations");
  if (error) return [];
  return data.flatMap((row) =>
    isRole(row.role) ? [{ id: row.invitation_id, orgId: row.org_id, organizationName: row.organization_name, role: row.role, invitedBy: row.invited_by_name }] : [],
  );
}
