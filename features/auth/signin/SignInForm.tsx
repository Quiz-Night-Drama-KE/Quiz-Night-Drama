"use client";

import Link from "next/link";
import { EmailField, PasswordField } from "@/components/ui/fields/form-fields";
import { signIn } from "../actions";
import { Captcha, useCaptchaReady } from "../form/Captcha";
import { FormMessage } from "../form/FormMessage";
import { SubmitButton } from "../form/SubmitButton";
import { useAuthForm } from "../form/useAuthForm";

export function SignInForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(signIn);
  const captcha = useCaptchaReady();

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <EmailField
        placeholder="Enter email e.g. alex@quiznights.com"
        defaultValue={state.email}
        error={errorFor("email")}
        onChange={clearError("email")}
      />
      {/* The link sits under the field, so tabbing goes email → password → forgot password. */}
      <div className="grid gap-1">
        <PasswordField
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errorFor("password")}
          onChange={clearError("password")}
        />
        <Link
          href="/forgot-password"
          className="-mb-2 inline-flex min-h-11 items-center justify-self-end text-sm font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2"
        >
          Forgot password?
        </Link>
      </div>
      <Captcha resetOn={state} onReadyChange={captcha.setReady} />
      <SubmitButton isPending={isPending} captchaReady={captcha.ready} pendingLabel="Signing in…">
        Login
      </SubmitButton>
    </form>
  );
}
