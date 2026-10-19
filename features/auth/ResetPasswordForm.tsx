"use client";

import { updatePassword } from "./actions";
import { FormMessage } from "./FormMessage";
import { PasswordField } from "./PasswordField";
import { SubmitButton } from "./SubmitButton";
import { useAuthForm } from "./useAuthForm";

export function ResetPasswordForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(updatePassword);

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <PasswordField label="New password" autoComplete="new-password" error={errorFor("password")} onChange={clearError("password")} showRules />
      <SubmitButton isPending={isPending} pendingLabel="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}
