"use client";

import { requestPasswordReset } from "./actions";
import { EmailField } from "@/components/ui/form-fields";
import { CheckEmail } from "./CheckEmail";
import { Captcha, useCaptchaReady } from "./Captcha";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";

export function ForgotPasswordForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(requestPasswordReset);
  const captcha = useCaptchaReady();

  if (state.done) {
    return (
      <CheckEmail title="Check your email" footnote="Didn’t get it? Check your spam folder, or go back and send it again.">
        If there’s an account for <b>{state.email}</b>, a reset link is on its way. It expires in 1 hour.
      </CheckEmail>
    );
  }

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <EmailField placeholder="Enter your email e.g. alex@quiznights.com" defaultValue={state.email} error={errorFor("email")} onChange={clearError("email")} />
      <Captcha resetOn={state} onReadyChange={captcha.setReady} />
      <SubmitButton isPending={isPending} captchaReady={captcha.ready} pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}
