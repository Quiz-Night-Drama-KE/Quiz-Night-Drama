import "server-only";

import type { Host } from "@/lib/auth/host";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import type { Member } from "@/lib/account/members";
import type { Invitation } from "./PendingInvitations";

const isRole = (role: string): role is Role => role in ROLE_LABELS;

/** Everyone in the host's organization, owner first, then newest to join first. */
export async function listMembers(host: Host): Promise<Member[] | null> {
  const { data, error } = await host.supabase.rpc("list_organization_members", { target_org_id: host.orgId });
  if (error) {
    console.error("Couldn't list organization members", error.code, error.message);
    return null;
  }
  return data
    .flatMap((row) => (isRole(row.role) ? [{ userId: row.user_id, email: row.email, displayName: row.display_name, role: row.role, joinedAt: row.joined_at }] : []))
    .sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner") || b.joinedAt.localeCompare(a.joinedAt));
}

/** How long an expired invitation stays listed, so the owner can see it lapsed and send it again. */
const EXPIRED_SHOWN_DAYS = 30;

/** Invitations not yet accepted, including ones that expired in the last 30 days. */
export async function listInvitations(host: Host): Promise<Invitation[]> {
  const { data } = await host.supabase
    .from("invitations")
    .select("id, email, role, expires_at")
    .eq("org_id", host.orgId)
    .gt("expires_at", new Date(Date.now() - EXPIRED_SHOWN_DAYS * 24 * 60 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false });
  return (data ?? []).flatMap((row) => (isRole(row.role) ? [{ id: row.id, email: row.email, role: row.role, expiresAt: row.expires_at }] : []));
}
