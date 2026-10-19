"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getHost } from "@/lib/auth/host";

const REMOVE_ERRORS: Record<string, string> = {
  "42501": "Only an owner or admin can remove people.",
  "22023": "The owner and you can’t be removed here.",
  P0002: "That person has already left this organization.",
};

/** Removes someone from the host's organization. The database checks the role again. */
export async function removeMember(userId: string): Promise<{ error?: string }> {
  if (!z.uuid().safeParse(userId).success) return { error: "That person couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Sign in again." };
  if (host.role === "host") return { error: REMOVE_ERRORS["42501"] };
  const { error } = await host.supabase.rpc("remove_organization_member", { target_org_id: host.orgId, target_user_id: userId });
  if (error) return { error: REMOVE_ERRORS[error.code] ?? "They couldn’t be removed. Try again." };
  revalidatePath("/users");
  return {};
}
