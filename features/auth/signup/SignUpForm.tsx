"use client";

import Link from "next/link";
import { EmailField, PasswordField, TextField } from "@/components/ui/fields/form-fields";
import { PASSWORD_RULES } from "../schema";
import { authLinkClass } from "../form/AuthHeading";
import { signUp } from "../actions";
import { CheckEmail } from "./CheckEmail";
import { Captcha, useCaptchaReady } from "../form/Captcha";
import { FormMessage } from "../form/FormMessage";
import { SubmitButton } from "../form/SubmitButton";
import { useAuthForm } from "../form/useAuthForm";

/** Creates an organization and its owner's account. */
export function SignUpForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(signUp);
  const captcha = useCaptchaReady();

  if (state.done) {
    return (
      // Supabase answers the same way for an email that already has an account (so the form can't be used
      // to find out who has one), so this covers both cases instead of promising an email that may not come.
      <CheckEmail
        title="Check your email"
        footnote={
          <>
            Already have an account? No email is sent in that case.{" "}
            <Link href="/forgot-password" className={authLinkClass}>
              Reset your password
            </Link>{" "}
            if you can’t log in.
          </>
        }
      >
        If <b>{state.email}</b> is new to Quiz Night Drama, we’ve sent a link to
        finish setting up your organization. It can take a minute to arrive.
      </CheckEmail>
    );
  }

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <TextField required name="organization" label="Organization name" placeholder="Enter your quiz business, e.g. “Nairobi Quiz Co.”" autoComplete="organization" maxLength={120} error={errorFor("organization")} onChange={clearError("organization")} />
      <TextField required name="name" label="Your name" placeholder="Enter your name e.g. Alex Kimani" autoComplete="name" maxLength={80} error={errorFor("name")} onChange={clearError("name")} />
      <EmailField required placeholder="Enter your email e.g. alex@quiznights.com" defaultValue={state.email} error={errorFor("email")} onChange={clearError("email")} />
      <PasswordField required placeholder="Enter your password" autoComplete="new-password" error={errorFor("password")} onChange={clearError("password")} rules={PASSWORD_RULES} />
      <Captcha resetOn={state} onReadyChange={captcha.setReady} onFailedChange={captcha.setFailed} />
      <SubmitButton isPending={isPending} captchaReady={captcha.ready} captchaFailed={captcha.failed} pendingLabel="Creating your organization…">
        Create organization
      </SubmitButton>
    </form>
  );
}
