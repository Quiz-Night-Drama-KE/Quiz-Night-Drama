import "server-only";

import type { Host } from "@/lib/auth/host";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import type { Member } from "@/lib/account/members";

const isRole = (role: string): role is Role => role in ROLE_LABELS;

/** Everyone in the host's organization, owner first. */
export async function listMembers(host: Host): Promise<Member[] | null> {
  const { data, error } = await host.supabase.rpc("list_organization_members", { target_org_id: host.orgId });
  if (error) {
    console.error("Couldn't list organization members", error.code, error.message);
    return null;
  }
  return data.flatMap((row) =>
    isRole(row.role) ? [{ userId: row.user_id, email: row.email, displayName: row.display_name, role: row.role, joinedAt: row.joined_at }] : [],
  );
}
