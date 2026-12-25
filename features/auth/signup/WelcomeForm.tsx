"use client";

import { FormMessage } from "../form/FormMessage";
import { PasswordField, TextField } from "@/components/ui/fields/form-fields";
import { PASSWORD_RULES } from "../schema";
import { SubmitButton } from "../form/SubmitButton";
import { useAuthForm } from "../form/useAuthForm";
import { completeInvitation } from "./welcomeActions";

/** Name and password for someone joining by invitation. */
export function WelcomeForm({
  invitationId,
  organizationName,
}: Readonly<{ invitationId: string; organizationName: string }>) {
  const { state, formAction, isPending, formRef, errorFor, clearError } =
    useAuthForm(completeInvitation);
  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      <FormMessage>{state.errors?.form}</FormMessage>
      <input type="hidden" name="invitation" value={invitationId} />
      <TextField
        required
        name="name"
        label="Your name"
        placeholder="Enter your name e.g. Alex Kimani"
        autoComplete="name"
        maxLength={80}
        error={errorFor("name")}
        onChange={clearError("name")}
      />
      <PasswordField
        required
        label="Choose a password"
        placeholder="Enter your password"
        autoComplete="new-password"
        error={errorFor("password")}
        onChange={clearError("password")}
        rules={PASSWORD_RULES}
      />
      <SubmitButton isPending={isPending} pendingLabel="Joining…">
        Join {organizationName}
      </SubmitButton>
    </form>
  );
}
