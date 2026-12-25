"use client";

import { KeyIcon, MailIcon } from "@/components/icons";
import { FormField, PasswordField, TextField } from "@/components/ui/fields/form-fields";
import { PASSWORD_RULES } from "@/features/auth/schema";
import { useState } from "react";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback/notice";
import { Input } from "@/components/ui/inputs/input";
import { Captcha } from "@/features/auth/form/Captcha";
import { updateEmail, updatePassword } from "./actions";
import { CardForm, SettingsSection, useDirtyForm } from "./SettingsLayout";

/** Changing the sign-in email and password. */
export function SecuritySettings({
  email,
  pendingEmail,
  emailChangeStep,
  hasPassword,
  usesGoogle,
}: Readonly<{ email: string; pendingEmail?: string; emailChangeStep?: "half" | "done"; hasPassword: boolean; usesGoogle: boolean }>) {
  const emailForm = useDirtyForm(updateEmail);
  // While a change waits for its links, asking again only hits the email limit, so the form stays tucked away.
  const [isChoosingAnother, setIsChoosingAnother] = useState(false);
  const showForm = !pendingEmail || isChoosingAnother;
  const password = useDirtyForm(updatePassword);
  return (
    <>
      <SettingsSection
        id="email"
        icon={MailIcon}
        title="Email address"
        description={usesGoogle ? "Your Google account’s email. Sign-in links and password resets go here too." : "Where sign-in links and password resets are sent."}
      >
        {emailChangeStep === "done" && !pendingEmail && (
          <Notice tone="success" role="status" title="Email changed">
            You now sign in with <b>{email}</b>.
          </Notice>
        )}
        {pendingEmail && (
          <Notice
            tone="info"
            role="status"
            title={emailChangeStep === "half" ? "One more step to change your email" : "Your email change is waiting for confirmation"}
            action={
              !isChoosingAnother && (
                <Button variant="link" size="sm" className="px-0" onClick={() => setIsChoosingAnother(true)}>
                  Use a different address instead
                </Button>
              )
            }
          >
            {emailChangeStep === "half" ? "One link is confirmed. Open the link in the other inbox to finish." : "Open the link in both inboxes to finish."} We sent one to{" "}
            <b>{email}</b> and one to <b>{pendingEmail}</b>. Until then, keep signing in with <b>{email}</b>.
          </Notice>
        )}
        {showForm && (
        <CardForm
          action={emailForm.formAction}
          state={emailForm.state}
          isPending={emailForm.isPending}
          isDirty={emailForm.isDirty}
          hint="We’ll send a link to confirm the new address."
          submitLabel="Change email"
          pendingLabel="Sending…"
        >
          <FormField id="account-current-email" label="Current email">
            {(control) => (
              <div className="flex items-center gap-2">
                <Input {...control} value={email} readOnly className="bg-ink-50 text-ink-600" />
                <Chip variant="success">Verified</Chip>
              </div>
            )}
          </FormField>
          <TextField id="account-email" name="email" label="New email" type="email" inputMode="email" autoComplete="email" onChange={() => emailForm.markDirty()} />
        </CardForm>
        )}
      </SettingsSection>

      <SettingsSection
        id="security"
        icon={KeyIcon}
        title="Password"
        description={hasPassword ? "Use a password you don’t use anywhere else. You’ll need your current one to change it." : "You sign in with Google. Set a password if you’d also like to sign in with your email."}
      >
        {/* A new key after each save clears the password fields. */}
        <div key={password.state.savedCount ?? 0} className="contents">
          <CardForm
            action={password.formAction}
            state={password.state}
            isPending={password.isPending}
            isDirty={password.isDirty}
            submitLabel={hasPassword ? "Change password" : "Set password"}
            pendingLabel="Saving…"
          >
            {hasPassword && <PasswordField id="current-password" name="current_password" label="Current password" autoComplete="current-password" onChange={() => password.markDirty()} />}
            <PasswordField id="new-password" name="password" label={hasPassword ? "New password" : "Password"} autoComplete="new-password" rules={PASSWORD_RULES} onChange={() => password.markDirty()} />
            <TextField id="account-confirm" name="confirm" label={hasPassword ? "Confirm new password" : "Confirm password"} type="password" autoComplete="new-password" onChange={() => password.markDirty()} />
            <Captcha resetOn={password.state} />
          </CardForm>
        </div>
      </SettingsSection>
    </>
  );
}
