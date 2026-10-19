"use client";

import { signUp } from "./actions";
import { CheckEmail } from "./CheckEmail";
import { EmailField } from "./EmailField";
import { FormMessage } from "./FormMessage";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "./SubmitButton";
import { TextField } from "./TextField";
import { useAuthForm } from "./useAuthForm";

/** Creates an organization and its owner's account. */
export function SignUpForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(signUp);

  if (state.done) {
    return (
      <CheckEmail title="Check your email">
        We sent a link to <b>{state.email}</b>. Open it to finish setting up your organization.
      </CheckEmail>
    );
  }

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <TextField name="organization" label="Organization name" hint="Your quiz business, e.g. “Nairobi Quiz Co.”" autoComplete="organization" maxLength={120} error={errorFor("organization")} onChange={clearError("organization")} />
      <TextField name="name" label="Your name" autoComplete="name" maxLength={80} error={errorFor("name")} onChange={clearError("name")} />
      <EmailField defaultValue={state.email} error={errorFor("email")} onChange={clearError("email")} />
      <PasswordField autoComplete="new-password" error={errorFor("password")} onChange={clearError("password")} showRules />
      <SubmitButton isPending={isPending} pendingLabel="Creating your organization…">
        Create organization
      </SubmitButton>
    </form>
  );
}
