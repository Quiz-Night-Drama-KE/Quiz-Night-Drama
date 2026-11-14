"use client";

import Link from "next/link";
import { signIn } from "./actions";
import { Captcha } from "./Captcha";
import { EmailField } from "./EmailField";
import { FormMessage } from "./FormMessage";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";

export function SignInForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(signIn);

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <EmailField defaultValue={state.email} error={errorFor("email")} onChange={clearError("email")} />
      <PasswordField
        autoComplete="current-password"
        error={errorFor("password")}
        onChange={clearError("password")}
        labelAction={
          <Link href="/forgot-password" className="-my-2 inline-flex min-h-11 items-center text-sm font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2">
            Forgot password?
          </Link>
        }
      />
      <Captcha resetOn={state} />
      <SubmitButton isPending={isPending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
