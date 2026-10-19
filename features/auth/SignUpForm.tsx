"use client";

import { signUp } from "./actions";
import { CheckEmail } from "./CheckEmail";
import { EmailField } from "./EmailField";
import { FormMessage } from "./FormMessage";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";

export function SignUpForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(signUp);

  if (state.done) {
    return (
      <CheckEmail title="Check your email">
        We sent a link to <b>{state.email}</b>. Open it to finish creating your account.
      </CheckEmail>
    );
  }

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <EmailField defaultValue={state.email} error={errorFor("email")} onChange={clearError("email")} />
      <PasswordField autoComplete="new-password" error={errorFor("password")} onChange={clearError("password")} showRules />
      <SubmitButton isPending={isPending} pendingLabel="Creating your account…">
        Create account
      </SubmitButton>
    </form>
  );
}
