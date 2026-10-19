"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHost } from "@/lib/auth/host";

const REMOVE_ERRORS: Record<string, string> = {
  "42501": "You can’t remove this person. Admins remove hosts; the owner removes admins.",
  "22023": "You can’t remove yourself.",
  P0002: "That person has already left this organization.",
};

/** Removes someone from the organization. Their account is deleted if this was their only organization. */
export async function removeMember(userId: string): Promise<{ error?: string }> {
  if (!z.uuid().safeParse(userId).success) return { error: "That person couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Sign in again." };
  const { error } = await host.supabase.rpc("remove_organization_member", { target_org_id: host.orgId, target_user_id: userId });
  if (error) return { error: REMOVE_ERRORS[error.code] ?? "They couldn’t be removed. Try again." };
  revalidatePath("/users");
  return {};
}
