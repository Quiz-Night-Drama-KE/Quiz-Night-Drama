"use client";

import { KeyIcon, MailIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Captcha } from "@/features/auth/Captcha";
import { PasswordField } from "@/features/auth/PasswordField";
import { updateEmail, updatePassword } from "./actions";
import { CardForm, SettingsSection, useDirtyForm } from "./SettingsLayout";

/** Changing the sign-in email and password. */
export function SecuritySettings({ email }: Readonly<{ email: string }>) {
  const emailForm = useDirtyForm(updateEmail);
  const password = useDirtyForm(updatePassword);
  return (
    <>
      <SettingsSection id="email" icon={MailIcon} title="Email address" description="Where sign-in links and password resets are sent.">
        <CardForm
          action={emailForm.formAction}
          state={emailForm.state}
          isPending={emailForm.isPending}
          isDirty={emailForm.isDirty}
          hint="We’ll send a link to confirm the new address."
          submitLabel="Change email"
          pendingLabel="Sending…"
        >
          <Field>
            <FieldLabel htmlFor="account-current-email">Current email</FieldLabel>
            <div className="flex items-center gap-2">
              <Input id="account-current-email" value={email} readOnly className="bg-ink-50 text-ink-600" />
              <Chip variant="success">Verified</Chip>
            </div>
          </Field>
          <Field>
            <FieldLabel htmlFor="account-email">New email</FieldLabel>
            <Input id="account-email" name="email" type="email" inputMode="email" autoComplete="email" onChange={emailForm.markDirty} />
          </Field>
        </CardForm>
      </SettingsSection>

      <SettingsSection id="security" icon={KeyIcon} title="Password" description="Use a password you don’t use anywhere else. You’ll need your current one to change it.">
        {/* A new key after each save clears the password fields. */}
        <div key={password.state.savedCount ?? 0} className="contents">
          <CardForm
            action={password.formAction}
            state={password.state}
            isPending={password.isPending}
            isDirty={password.isDirty}
            hint="At least 8 characters, with a letter and a number."
            submitLabel="Change password"
            pendingLabel="Saving…"
          >
            <PasswordField id="current-password" name="current_password" label="Current password" autoComplete="current-password" onChange={password.markDirty} />
            <PasswordField id="new-password" name="password" label="New password" autoComplete="new-password" showRules onChange={password.markDirty} />
            <Field>
              <FieldLabel htmlFor="account-confirm">Confirm new password</FieldLabel>
              <Input id="account-confirm" name="confirm" type="password" autoComplete="new-password" onChange={password.markDirty} />
            </Field>
            <Captcha resetOn={password.state} />
          </CardForm>
        </div>
      </SettingsSection>
    </>
  );
}
