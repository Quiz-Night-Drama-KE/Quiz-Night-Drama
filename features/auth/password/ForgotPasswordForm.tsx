"use client";

import { requestPasswordReset } from "../actions";
import { EmailField } from "@/components/ui/fields/form-fields";
import { CheckEmail } from "../signup/CheckEmail";
import { Captcha, useCaptchaReady } from "../form/Captcha";
import { FormMessage } from "../form/FormMessage";
import { SubmitButton } from "../form/SubmitButton";
import { useAuthForm } from "../form/useAuthForm";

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
      <EmailField required placeholder="Enter your email e.g. alex@quiznights.com" defaultValue={state.email} error={errorFor("email")} onChange={clearError("email")} />
      <Captcha resetOn={state} onReadyChange={captcha.setReady} onFailedChange={captcha.setFailed} />
      <SubmitButton isPending={isPending} captchaReady={captcha.ready} captchaFailed={captcha.failed} pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}
