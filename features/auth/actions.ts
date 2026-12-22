"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { fieldErrors } from "@/lib/actions/common";
import { SITE_URL } from "@/lib/site/seo";
import { SIGN_UP_OPEN } from "@/lib/auth/signUp";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/sessionLifetime";
import { createClient } from "@/lib/supabase/server";
import { CAPTCHA_FAILED, CAPTCHA_MESSAGE, captchaToken } from "./form/captchaToken";
import { signUpErrorMessage } from "./signup/signUpErrors";
import { HOME_PATH } from "@/lib/auth/routes";
import {
  type AuthField,
  type AuthFormState,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./schema";

/** Where auth emails and OAuth providers send people back to. */
async function siteOrigin(): Promise<string> {
  // Production links always use the site's own address, never one taken from the request.
  if (process.env.VERCEL_ENV === "production") {
    return SITE_URL;
  }
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  if (origin) {
    return origin;
  }
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${requestHeaders.get("host")}`;
}

const text = (formData: FormData, key: string): string => String(formData.get(key) ?? "");

export async function signIn(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({ email: text(formData, "email"), password: text(formData, "password") });
  if (!parsed.success) {
    return { errors: fieldErrors<AuthField | "form">(parsed.error.issues), email: text(formData, "email") };
  }

  // "Keep me signed in" unticked: sign-in cookies end with the browser (shared venue laptops).
  const sessionOnly = formData.get("remember") !== "on";
  const cookieStore = await cookies();
  if (sessionOnly) {
    cookieStore.set(SESSION_ONLY_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  } else {
    cookieStore.delete(SESSION_ONLY_COOKIE);
  }
  const supabase = await createClient({ sessionOnly });
  const { error } = await supabase.auth.signInWithPassword({ ...parsed.data, options: { captchaToken: captchaToken(formData) } });
  if (error) {
    const message =
      error.code === CAPTCHA_FAILED
        ? CAPTCHA_MESSAGE
        : error.code === "email_not_confirmed"
          ? "Confirm your email first. Check your inbox for the link we sent."
          : "That email and password don’t match an account. Check them and try again.";
    return { errors: { form: message }, email: parsed.data.email };
  }
  redirect(HOME_PATH);
}

export async function signUp(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!SIGN_UP_OPEN) {
    return { errors: { form: "New accounts are by invitation for now. Ask for a demo on WhatsApp." }, email: text(formData, "email") };
  }
  const parsed = signUpSchema.safeParse({
    name: text(formData, "name"),
    organization: text(formData, "organization"),
    email: text(formData, "email"),
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { errors: fieldErrors<AuthField | "form">(parsed.error.issues), email: text(formData, "email") };
  }

  const supabase = await createClient();
  // The sign-up trigger creates the organization from organization_name, with this person as owner.
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${await siteOrigin()}/auth/callback`,
      captchaToken: captchaToken(formData),
      data: { display_name: parsed.data.name, organization_name: parsed.data.organization },
    },
  });
  if (error) {
    // Not the message: Supabase can include the email address in it.
    console.error("Sign-up failed", error.status, error.code);
    return { errors: { form: signUpErrorMessage(error) }, email: parsed.data.email };
  }
  return { done: true, email: parsed.data.email };
}

export async function requestPasswordReset(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse({ email: text(formData, "email") });
  if (!parsed.success) {
    return { errors: fieldErrors<AuthField | "form">(parsed.error.issues), email: text(formData, "email") };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
    captchaToken: captchaToken(formData),
  });
  if (error?.code === CAPTCHA_FAILED) {
    return { errors: { form: CAPTCHA_MESSAGE }, email: parsed.data.email };
  }
  if (error?.status === 429) {
    return { errors: { form: "Too many emails were sent recently. Wait a few minutes, then try again." }, email: parsed.data.email };
  }
  if (error) {
    // Never shown to the person (it could reveal whether an account exists), but logged so delivery problems are visible.
    console.error("Password reset email failed", error.code, error.message);
  }
  // Show the same result whether or not an account exists, so the form can't be used to find accounts.
  return { done: true, email: parsed.data.email };
}

export async function updatePassword(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({ password: text(formData, "password") });
  if (!parsed.success) {
    return { errors: fieldErrors<AuthField | "form">(parsed.error.issues) };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) {
    return { errors: { form: "Your reset link has expired. Ask for a new one." } };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error?.code === "same_password") {
    return { errors: { password: "That’s your current password. Choose a different one." } };
  }
  if (error) {
    return { errors: { form: "Your password couldn’t be changed. Try again, or ask for a new link." } };
  }
  redirect(HOME_PATH);
}

export async function signInWithGoogle(): Promise<void> {
  // Google sign-in has no checkbox, so it keeps the host signed in.
  (await cookies()).delete(SESSION_ONLY_COOKIE);
  const supabase = await createClient({ sessionOnly: false });
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await siteOrigin()}/auth/callback`,
      // Always show Google's account chooser, so a browser already signed in to Google (say, as
      // another person) doesn't silently log into that account.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    redirect("/login?error=google");
  }
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(SESSION_ONLY_COOKIE);
  redirect("/login");
}
