"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { fieldErrors } from "@/lib/actions/common";
import { ACTIVE_ORG_COOKIE } from "@/lib/auth/host";
import { isLeakedPassword, LEAKED_PASSWORD_MESSAGE } from "@/lib/auth/leakedPassword";
import { createClient } from "@/lib/supabase/server";
import { HOME_PATH } from "@/lib/auth/routes";
import { type AuthField, type AuthFormState, welcomeSchema } from "../schema";

const text = (formData: FormData, key: string): string => String(formData.get(key) ?? "");

export async function completeInvitation(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = welcomeSchema.safeParse({ name: text(formData, "name"), password: text(formData, "password"), invitation: text(formData, "invitation") });
  if (!parsed.success) return { errors: fieldErrors<AuthField>(parsed.error.issues) };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return { errors: { form: "Your invitation link has expired. Ask for a new one." } };

  if (await isLeakedPassword(parsed.data.password)) return { errors: { password: LEAKED_PASSWORD_MESSAGE } };

  const { error: profileError } = await supabase.auth.updateUser({ password: parsed.data.password, data: { display_name: parsed.data.name } });
  if (profileError) return { errors: { form: "Your details couldn’t be saved. Try again." } };

  const { data: orgId, error } = await supabase.rpc("respond_to_invitation", { target_invitation_id: parsed.data.invitation, accept: true });
  if (error || !orgId) {
    return { errors: { form: error?.code === "22023" ? "This invitation has expired. Ask for a new one." : "You couldn’t join the organization. Ask for a new invitation." } };
  }
  (await cookies()).set(ACTIVE_ORG_COOKIE, orgId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect(HOME_PATH);
}
