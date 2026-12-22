"use server";

import { revalidatePath } from "next/cache";
import { getHost } from "@/lib/auth/host";

/** Hides the setup checklist for the host's organization, for every member. */
export async function dismissSetupChecklist(): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };
  const { error } = await host.supabase.rpc("dismiss_setup_checklist", { target_org_id: host.orgId });
  if (error) return { error: "The checklist couldn’t be hidden. Try again." };
  revalidatePath("/nights");
  return {};
}

/** Brings the setup checklist back for the host's organization, for every member. Steps already done stay ticked. */
export async function restoreSetupChecklist(): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };
  const { error } = await host.supabase.rpc("restore_setup_checklist", { target_org_id: host.orgId });
  if (error) return { error: "The checklist couldn’t be shown. Try again." };
  revalidatePath("/", "layout");
  return {};
}
