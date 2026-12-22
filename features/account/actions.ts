"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { email as emailSchema, newPassword } from "@/features/auth/schema";
import { CAPTCHA_FAILED, CAPTCHA_MESSAGE, captchaToken } from "@/features/auth/form/captchaToken";
import { HOME_PATH } from "@/lib/auth/routes";
import type { FormResult } from "@/lib/actions/common";
import { ACTIVE_ORG_COOKIE, getHost } from "@/lib/auth/host";
import { removeOrganizationImages } from "@/lib/storage/organizationImages";
import { hasPassword } from "@/lib/account/signInMethod";
import { createAdminClient } from "@/lib/supabase/admin";

export type FormState = FormResult & { savedCount?: number };

const SIGNED_OUT =
  "You’ve been signed out. Log in again to change your account.";
const saved = (previous: FormState, message: string): FormState => ({ message, savedCount: (previous.savedCount ?? 0) + 1 });

export async function updateDisplayName(previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.string().trim().min(1, "Enter your name.").max(80, "Keep your name to 80 characters.").safeParse(formData.get("display_name"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.auth.updateUser({ data: { display_name: parsed.data } });
  if (error) return { error: "Your name couldn’t be saved. Try again." };
  revalidatePath("/", "layout");
  return saved(previous, "Name saved.");
}

export async function updateEmail(previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(formData.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  // Read the email fresh: the session's copy keeps the old address until it refreshes after a change.
  const { data } = await host.supabase.auth.getUser();
  const currentEmail = data.user?.email ?? host.email;
  if (parsed.data.toLowerCase() === currentEmail?.toLowerCase()) return { error: "That’s already your email address." };
  const origin = (await headers()).get("origin");
  const { error } = await host.supabase.auth.updateUser({ email: parsed.data }, { emailRedirectTo: `${origin}/auth/callback?next=/account` });
  if (error) {
    return { error: error.status === 429 ? "Too many emails were sent recently. Wait a few minutes, then try again." : "Your email couldn’t be changed. Try a different address." };
  }
  // With "Secure email change" on, both addresses get a link and both must be clicked.
  return saved(previous, `Confirm the change from both your current email and ${parsed.data}. Until then, keep signing in with your current email.`);
}

const PASSWORD_ERRORS: Record<string, string> = {
  same_password: "Choose a password you haven’t used for this account.",
  reauthentication_needed: "For security, sign out and back in, then change your password.",
};

export async function updatePassword(previous: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const parsed = newPassword.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (password !== String(formData.get("confirm") ?? "")) return { error: "The two passwords don’t match." };
  const host = await getHost();
  if (!host?.email) return { error: SIGNED_OUT };
  const { data: account } = await host.supabase.auth.getUser();
  if (!hasPassword(account.user)) return setFirstPassword(host, account.user!.id, parsed.data, previous);
  const current = String(formData.get("current_password") ?? "");
  if (!current) return { error: "Enter your current password." };
  // Confirm it's really you before changing the password, as banks and most apps do.
  const { error: wrongCurrent } = await host.supabase.auth.signInWithPassword({ email: host.email, password: current, options: { captchaToken: captchaToken(formData) } });
  if (wrongCurrent?.code === CAPTCHA_FAILED) return { error: CAPTCHA_MESSAGE };
  if (wrongCurrent) {
    return { error: wrongCurrent.status === 429 ? "Too many attempts. Wait a few minutes, then try again." : "Your current password isn’t right." };
  }
  if (current === password) return { error: "Choose a password you haven’t used for this account." };
  const { error } = await host.supabase.auth.updateUser({ password: parsed.data });
  if (error) {
    return { error: PASSWORD_ERRORS[error.code ?? ""] ?? "Your password couldn’t be changed. Try again." };
  }
  return saved(previous, "Password changed.");
}

/**
 * Someone who signed in with Google sets their first password. Being signed in is the proof (there's no current
 * password to check); the server then records that the account has one, so later changes ask for it.
 */
async function setFirstPassword(host: NonNullable<Awaited<ReturnType<typeof getHost>>>, userId: string, password: string, previous: FormState): Promise<FormState> {
  const { error } = await host.supabase.auth.updateUser({ password });
  if (error) return { error: PASSWORD_ERRORS[error.code ?? ""] ?? "Your password couldn’t be set. Try again." };
  const { error: recordError } = await createAdminClient().auth.admin.updateUserById(userId, { app_metadata: { has_password: true } });
  if (recordError) console.error("Couldn't record that the account has a password", recordError.message);
  revalidatePath("/account");
  return saved(previous, "Password set. You can now also sign in with your email and password.");
}

export async function updateOrganizationName(previous: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.string().trim().min(1, "Enter the organization’s name.").max(120, "Keep the name to 120 characters.").safeParse(formData.get("name"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  if (host.role === "host") return { error: "Only an owner or admin can rename the organization." };
  // RLS also allows this only for owners and admins.
  const { data, error } = await host.supabase.from("organizations").update({ name: parsed.data }).eq("id", host.orgId).select("id");
  if (error || !data?.length) return { error: "The name couldn’t be saved. Try again." };
  revalidatePath("/", "layout");
  return saved(previous, "Organization name saved.");
}

/**
 * The owner deletes the organization and everything in it. Members whose only organization
 * it was (the owner included) have their accounts deleted; the owner is then signed out.
 */
export async function deleteOrganization(confirmName: string): Promise<{ error?: string }> {
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  if (host.role !== "owner") return { error: "Only the owner can delete the organization." };
  // Check the typed name before removing anything (the database checks it again).
  const { data: organization } = await host.supabase.from("organizations").select("name").eq("id", host.orgId).maybeSingle();
  if (!organization || confirmName.trim().toLowerCase() !== organization.name.trim().toLowerCase()) {
    return { error: "The name you typed doesn’t match the organization." };
  }
  const imagesRemoved = await removeOrganizationImages(host.supabase, host.orgId);
  if (!imagesRemoved) return { error: "The organization’s images couldn’t be removed, so nothing was deleted. Try again." };
  const { data: ownAccountDeleted, error } = await host.supabase.rpc("delete_organization", { target_org_id: host.orgId, confirm_name: confirmName });
  if (error) return { error: error.code === "22023" ? "The name you typed doesn’t match the organization." : "The organization couldn’t be deleted. Try again." };
  (await cookies()).delete(ACTIVE_ORG_COOKIE);
  revalidatePath("/", "layout");
  if (ownAccountDeleted) {
    await host.supabase.auth.signOut();
    redirect("/login?error=deleted");
  }
  redirect(HOME_PATH);
}
