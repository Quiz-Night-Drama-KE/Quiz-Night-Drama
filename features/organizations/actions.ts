"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { HOME_PATH } from "@/features/auth/routes";
import { ACTIVE_ORG_COOKIE, getHost } from "@/lib/auth/host";
import { createClient } from "@/lib/supabase/server";

const ORG_COOKIE_OPTIONS = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 } as const;

async function workIn(orgId: string): Promise<void> {
  (await cookies()).set(ACTIVE_ORG_COOKIE, orgId, ORG_COOKIE_OPTIONS);
}

/** Switches the organization the host is working in. */
export async function switchOrganization(orgId: string): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Sign in again." };
  if (!z.uuid().safeParse(orgId).success || !host.orgIds.includes(orgId)) return { error: "You’re not a member of that organization." };
  await workIn(orgId);
  revalidatePath("/", "layout");
  redirect(HOME_PATH);
}

const RESPOND_ERRORS: Record<string, string> = {
  "42501": "This invitation isn’t for your email address.",
  "22023": "This invitation has expired. Ask for a new one.",
};

/** Accepts (and switches to) or declines an invitation. */
export async function respondToInvitation(invitationId: string, accept: boolean): Promise<{ error?: string }> {
  if (!z.uuid().safeParse(invitationId).success || typeof accept !== "boolean") return { error: "That invitation couldn’t be found." };
  const supabase = await createClient();
  const { data: orgId, error } = await supabase.rpc("respond_to_invitation", { target_invitation_id: invitationId, accept });
  if (error) return { error: RESPOND_ERRORS[error.code] ?? "That didn’t work. Try again." };
  revalidatePath("/", "layout");
  if (!orgId) return {};
  await workIn(orgId);
  redirect(HOME_PATH);
}
