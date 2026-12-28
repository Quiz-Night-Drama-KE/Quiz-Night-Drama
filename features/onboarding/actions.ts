"use server";

import { revalidatePath } from "next/cache";
import { getHost } from "@/lib/auth/host";

export async function dismissSetupChecklist(): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };
  const { error } = await host.supabase.rpc("dismiss_setup_checklist", { target_org_id: host.orgId });
  if (error) return { error: "The checklist couldn’t be hidden. Try again." };
  revalidatePath("/nights");
  return {};
}

export async function restoreSetupChecklist(): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };
  const { error } = await host.supabase.rpc("restore_setup_checklist", { target_org_id: host.orgId });
  if (error) return { error: "The checklist couldn’t be shown. Try again." };
  revalidatePath("/", "layout");
  return {};
}
