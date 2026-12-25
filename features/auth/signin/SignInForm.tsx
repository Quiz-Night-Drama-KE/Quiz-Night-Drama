"use client";

import Link from "next/link";
import { useState } from "react";
import { EmailField, PasswordField } from "@/components/ui/fields/form-fields";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { signIn } from "../actions";
import { Captcha, useCaptchaReady } from "../form/Captcha";
import { FormMessage } from "../form/FormMessage";
import { SubmitButton } from "../form/SubmitButton";
import { useAuthForm } from "../form/useAuthForm";
import { email as emailSchema } from "../schema";

export function SignInForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(signIn);
  const captcha = useCaptchaReady();
  // A mistyped email is caught on leaving the field, before a submit spends the human check.
  const [emailHint, setEmailHint] = useState<string | undefined>();

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <EmailField
        required
        placeholder="alex@quiznights.com"
        defaultValue={state.email}
        error={errorFor("email") ?? emailHint}
        onChange={() => {
          clearError("email")();
          if (emailHint) setEmailHint(undefined);
        }}
        onBlur={(event) => {
          const value = event.currentTarget.value;
          const result = value ? emailSchema.safeParse(value) : null;
          setEmailHint(result && !result.success ? result.error.issues[0].message : undefined);
        }}
      />
      <PasswordField
        required
        autoComplete="current-password"
        placeholder="Enter your password"
        error={errorFor("password")}
        onChange={clearError("password")}
      />
      {/* One row under the password, so tabbing goes password → keep signed in → forgot password. */}
      <div className="-my-2 flex flex-wrap items-center justify-between gap-x-4">
        <label htmlFor="remember" title="Leave unticked on a shared computer" className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink-900">
          <Checkbox id="remember" name="remember" value="on" />
          Keep me signed in
        </label>
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center text-sm font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2"
        >
          Forgot password?
        </Link>
      </div>
      <Captcha resetOn={state} onReadyChange={captcha.setReady} onFailedChange={captcha.setFailed} />
      <SubmitButton isPending={isPending} captchaReady={captcha.ready} captchaFailed={captcha.failed} pendingLabel="Signing in…">
        Log in
      </SubmitButton>
    </form>
  );
}
