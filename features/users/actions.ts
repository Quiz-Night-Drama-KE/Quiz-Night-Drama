"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { displayName } from "@/features/auth/schema";
import { getHost } from "@/lib/auth/host";
import { createAdminClient } from "@/lib/supabase/admin";

const REMOVE_ERRORS: Record<string, string> = {
  "42501": "Only the organization’s owner can remove people.",
  "22023": "You can’t remove yourself.",
  P0002: "That person has already left this organization.",
};

/** Removes someone from the organization. Their account is deleted if this was their only organization. */
export async function removeMember(userId: string): Promise<{ error?: string }> {
  if (!z.uuid().safeParse(userId).success) return { error: "That person couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };
  const { error } = await host.supabase.rpc("remove_organization_member", { target_org_id: host.orgId, target_user_id: userId });
  if (error) return { error: REMOVE_ERRORS[error.code] ?? "They couldn’t be removed. Try again." };
  revalidatePath("/users");
  return {};
}

/**
 * The owner renames a member (their display name). Email stays theirs to change: an owner who
 * could change someone's sign-in email could take over their account, including other organizations.
 */
export async function updateMemberName(userId: string, name: string): Promise<{ error?: string; errors?: { name?: string } }> {
  const parsedName = displayName.safeParse(name);
  if (!z.uuid().safeParse(userId).success) return { error: "That person couldn’t be found." };
  if (!parsedName.success) return { errors: { name: parsedName.error.issues[0].message } };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };
  if (host.role !== "owner") return { error: "Only the organization’s owner can edit other people’s details." };
  // RLS shows only this organization's members, so this also proves they belong to it.
  const { data: member } = await host.supabase.from("organization_members").select("user_id").eq("org_id", host.orgId).eq("user_id", userId).maybeSingle();
  if (!member) return { error: "That person isn’t in this organization." };

  const admin = createAdminClient();
  const { data: existing, error: readError } = await admin.auth.admin.getUserById(userId);
  if (readError || !existing.user) return { error: "Their details couldn’t be loaded. Try again." };
  const { error } = await admin.auth.admin.updateUserById(userId, { user_metadata: { ...existing.user.user_metadata, display_name: parsedName.data } });
  if (error) return { error: "Their name couldn’t be saved. Try again." };
  revalidatePath("/users");
  return {};
}
