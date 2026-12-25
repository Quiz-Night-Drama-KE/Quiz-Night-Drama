"use client";

import { updatePassword } from "../actions";
import { PasswordField } from "@/components/ui/fields/form-fields";
import { PASSWORD_RULES } from "../schema";
import { FormMessage } from "../form/FormMessage";
import { SubmitButton } from "../form/SubmitButton";
import { useAuthForm } from "../form/useAuthForm";

export function ResetPasswordForm() {
  const { state, formAction, isPending, formRef, errorFor, clearError } = useAuthForm(updatePassword);

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <PasswordField required label="New password" autoComplete="new-password" placeholder="Enter your password" error={errorFor("password")} onChange={clearError("password")} rules={PASSWORD_RULES} />
      <SubmitButton isPending={isPending} pendingLabel="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}
