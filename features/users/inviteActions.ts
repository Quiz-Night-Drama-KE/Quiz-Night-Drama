"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { email as emailSchema } from "@/features/auth/schema";
import { ROLE_LABELS } from "@/lib/account/identity/identity";
import type { FormResult } from "@/lib/actions/common";
import { getHost } from "@/lib/auth/host";
import { createAdminClient } from "@/lib/supabase/admin";

export type InviteState = FormResult & { sentCount?: number };

const INVITE_ERRORS: Record<string, string> = {
  "42501": "Only the organization’s owner can invite people.",
  "22023": "Enter a valid email address.",
  "23505": "That person is already in this organization.",
  TNI01: "You’ve sent a lot of invitations in a short time. Try again in an hour.",
  TNI02: "An invitation was just sent to that address. Wait 10 minutes before sending another.",
};

/** Failures that are about the address typed, so they show on the email field. */
const EMAIL_ERROR_CODES = new Set(["22023", "23505", "TNI02"]);

/**
 * Invites someone to the organization as an admin. New people get a branded email with a link to set up
 * their account; people who already have an account see the invitation when they next log in.
 */
export async function inviteMember(previous: InviteState, formData: FormData): Promise<InviteState> {
  const email = emailSchema.safeParse(formData.get("email") ?? "");
  // Everyone the owner invites joins as an admin.
  const role = { data: "admin" as const };
  if (!email.success) return { errors: { email: email.error.issues[0].message } };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };

  const { data, error } = await host.supabase.rpc("create_invitation", { target_org_id: host.orgId, invite_email: email.data, invite_role: role.data });
  const invitation = data?.[0];
  if (error || !invitation) {
    const message = INVITE_ERRORS[error?.code ?? ""] ?? "The invitation couldn’t be created. Try again.";
    return EMAIL_ERROR_CODES.has(error?.code ?? "") ? { errors: { email: message } } : { error: message };
  }
  const sent = (previous.sentCount ?? 0) + 1;
  revalidatePath("/users");
  revalidatePath("/nights");

  if (invitation.has_account) {
    return {
      sentCount: sent,
      message: `${email.data} already has a Quiz Night Drama account, so they’ll see your invitation next time they log in.`,
    };
  }
  const [{ data: organization }, { data: claims }] = await Promise.all([
    host.supabase.from("organizations").select("name").eq("id", host.orgId).maybeSingle(),
    host.supabase.auth.getClaims(),
  ]);
  const inviterName = claims?.claims.user_metadata?.display_name || host.email || "Your organization";
  const { error: mailError } = await createAdminClient().auth.admin.inviteUserByEmail(email.data, {
    data: { invitation_id: invitation.invitation_id, organization_name: organization?.name ?? "", inviter_name: inviterName, role: ROLE_LABELS[role.data] },
  });
  if (mailError) {
    console.error("Invite email failed", mailError.code, mailError.message);
    return {
      sentCount: sent,
      error:
        mailError.status === 429
          ? "The invitation is saved, but too many emails were sent recently. Use Resend in a few minutes."
          : "The invitation is saved, but the email couldn’t be sent. Try Resend.",
    };
  }
  return { sentCount: sent, message: `Invitation sent to ${email.data}.` };
}

/** Cancels a pending invitation. */
export async function cancelInvitation(invitationId: string): Promise<{ error?: string }> {
  if (!z.uuid().safeParse(invitationId).success) return { error: "That invitation couldn’t be found." };
  const host = await getHost();
  if (!host) return { error: "You’ve been signed out. Log in again." };
  const { error } = await host.supabase.rpc("cancel_invitation", { target_invitation_id: invitationId });
  if (error) return { error: error.code === "42501" ? "You can’t cancel this invitation." : "The invitation couldn’t be cancelled. Try again." };
  revalidatePath("/users");
  return {};
}
