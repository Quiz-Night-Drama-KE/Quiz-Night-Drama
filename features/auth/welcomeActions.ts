"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACTIVE_ORG_COOKIE } from "@/lib/auth/host";
import { createClient } from "@/lib/supabase/server";
import { HOME_PATH } from "./routes";
import { type AuthFormState, fieldErrors, welcomeSchema } from "./schema";

const text = (formData: FormData, key: string): string => String(formData.get(key) ?? "");

/** An invited person sets their name and password, then joins the organization that invited them. */
export async function completeInvitation(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = welcomeSchema.safeParse({ name: text(formData, "name"), password: text(formData, "password"), invitation: text(formData, "invitation") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return { errors: { form: "Your invitation link has expired. Ask for a new one." } };

  const { error: profileError } = await supabase.auth.updateUser({ password: parsed.data.password, data: { display_name: parsed.data.name } });
  if (profileError) return { errors: { form: "Your details couldn’t be saved. Try again." } };

  const { data: orgId, error } = await supabase.rpc("respond_to_invitation", { target_invitation_id: parsed.data.invitation, accept: true });
  if (error || !orgId) {
    return { errors: { form: error?.code === "22023" ? "This invitation has expired. Ask for a new one." : "You couldn’t join the organization. Ask for a new invitation." } };
  }
  (await cookies()).set(ACTIVE_ORG_COOKIE, orgId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect(HOME_PATH);
}
