"use client";

import { useActionState, useState } from "react";
import { CheckIcon, KeyIcon, MailIcon, OrganizationIcon, UserIcon, type AppIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/features/auth/FormMessage";
import { PasswordField } from "@/features/auth/PasswordField";
import { initialsFor, ROLE_LABELS, type Role } from "@/lib/account/identity";
import { cn } from "@/lib/utils";
import { type FormState, updateDisplayName, updateEmail, updateOrganizationName, updatePassword } from "./actions";

type Action = (previous: FormState, formData: FormData) => Promise<FormState>;

/**
 * One settings section: what it is on the left, the form on the right (stacked on phones),
 * and a footer with a hint and the save button, which stays disabled until something changes.
 */
/** A group of related settings, e.g. "Account details" or "Security". */
function SettingsGroup({ id, title, description, children }: { id: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-group`} className="grid gap-2 rounded-lg border border-ink-200 bg-ink-50/60 px-4 pt-5 pb-2 min-[860px]:px-6">
      <div className="grid gap-1 border-b border-ink-200 pb-4">
        <h2 id={`${id}-group`} className="font-display text-xl font-extrabold">
          {title}
        </h2>
        <p className="text-[0.92rem] text-ink-600">{description}</p>
      </div>
      {children}
    </section>
  );
}

function SettingsSection({ id, icon: Icon, title, description, children }: { id: string; icon: AppIcon; title: string; description: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="grid gap-4 border-t border-ink-200 py-8 first:border-t-0 first:pt-2 min-[860px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] min-[860px]:gap-10">
      <div className="grid content-start gap-1.5">
        <h3 id={`${id}-heading`} className="flex items-center gap-2 font-display text-lg font-extrabold">
          <Icon aria-hidden className="size-5 text-indigo-700" />
          {title}
        </h3>
        <p className="max-w-[40ch] text-[0.92rem] text-ink-600">{description}</p>
      </div>
      {children}
    </section>
  );
}

type CardFormProps = {
  action: (formData: FormData) => void;
  state: FormState;
  isPending: boolean;
  isDirty: boolean;
  hint?: string;
  submitLabel: string;
  pendingLabel: string;
  children: React.ReactNode;
};

function CardForm({ action, state, isPending, isDirty, hint, submitLabel, pendingLabel, children }: CardFormProps) {
  return (
    <form action={action} noValidate className="overflow-hidden rounded-lg border border-ink-200 bg-white">
      <div className="grid gap-4 p-4 min-[860px]:p-5">
        {children}
        {state.error && <FormMessage>{state.error}</FormMessage>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 bg-ink-50 px-4 py-3 min-[860px]:px-5">
        {state.message && !isDirty ? (
          <p role="status" className="flex items-center gap-1.5 text-sm font-bold text-success">
            <CheckIcon aria-hidden className="size-4" />
            {state.message}
          </p>
        ) : (
          <p className="text-sm text-ink-600">{hint}</p>
        )}
        <Button type="submit" size="sm" disabled={!isDirty || isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Tracks whether a form differs from what was last saved. A successful save resets it. */
function useDirtyForm(action: Action) {
  const [state, formAction, isPending] = useActionState<FormState, FormData>(action, {});
  const [dirtyFor, setDirtyFor] = useState<number | null>(null);
  const isDirty = dirtyFor === (state.savedCount ?? 0);
  const markDirty = () => setDirtyFor(state.savedCount ?? 0);
  return { state, formAction, isPending, isDirty, markDirty };
}

type AccountFormsProps = { displayName: string; email: string; organizationName: string; canRenameOrganization: boolean; role: Role };

export function AccountForms({ displayName, email, organizationName, canRenameOrganization, role }: AccountFormsProps) {
  const name = useDirtyForm(updateDisplayName);
  const emailForm = useDirtyForm(updateEmail);
  const password = useDirtyForm(updatePassword);
  const organization = useDirtyForm(updateOrganizationName);
  const [nameValue, setNameValue] = useState(displayName);

  return (
    <div className="grid max-w-260">
      {/* Who's signed in, and where: the summary people check first. */}
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-5">
        <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full bg-pink-100 font-display text-2xl font-extrabold text-magenta-700">
          {initialsFor(nameValue || email)}
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="truncate font-display text-xl font-extrabold">{nameValue || "Add your name"}</p>
          <p className="truncate text-ink-600">{email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <OrganizationIcon aria-hidden className="size-4 text-ink-600" />
          <span className="font-bold">{organizationName}</span>
          <Chip variant={role === "host" ? "default" : "button"}>{ROLE_LABELS[role]}</Chip>
        </div>
      </div>

      <div className="grid gap-6">
        <SettingsGroup id="account-details" title="Account details" description="Who you are and the quiz business you work in.">
        <SettingsSection id="profile" icon={UserIcon} title="Profile" description="How you appear to other members of your organization.">
          <CardForm action={name.formAction} state={name.state} isPending={name.isPending} isDirty={name.isDirty} hint="Up to 80 characters." submitLabel="Save" pendingLabel="Saving…">
            <Field>
              <FieldLabel htmlFor="account-name">Name</FieldLabel>
              <Input
                id="account-name"
                name="display_name"
                autoComplete="name"
                maxLength={80}
                placeholder="e.g. Imali Kenyani"
                value={nameValue}
                onChange={(event) => {
                  setNameValue(event.target.value);
                  name.markDirty();
                }}
              />
            </Field>
          </CardForm>
        </SettingsSection>

        <SettingsSection id="organization" icon={OrganizationIcon} title="Organization" description="Your quiz business. Everything you plan and run belongs to it.">
          <CardForm
            action={organization.formAction}
            state={organization.state}
            isPending={organization.isPending}
            isDirty={organization.isDirty && canRenameOrganization}
            hint={canRenameOrganization ? "Shown to your hosts." : "Only an owner or admin can rename the organization."}
            submitLabel="Save"
            pendingLabel="Saving…"
          >
            <Field>
              <FieldLabel htmlFor="account-org">Organization name</FieldLabel>
              <FieldDescription id="account-org-hint" className={cn(canRenameOrganization && "sr-only")}>
                Only an owner or admin can change this.
              </FieldDescription>
              <Input
                id="account-org"
                name="name"
                defaultValue={organizationName}
                maxLength={120}
                readOnly={!canRenameOrganization}
                aria-describedby="account-org-hint"
                className={cn(!canRenameOrganization && "bg-ink-50 text-ink-600")}
                onChange={organization.markDirty}
              />
            </Field>
            <p className="flex items-center gap-2 text-sm text-ink-600">
              Your role: <Chip variant={role === "host" ? "default" : "button"}>{ROLE_LABELS[role]}</Chip>
            </p>
          </CardForm>
        </SettingsSection>
        </SettingsGroup>

        <SettingsGroup id="security" title="Security" description="How you sign in. Keep these up to date so you never lose access.">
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
            </CardForm>
          </div>
        </SettingsSection>
        </SettingsGroup>
      </div>
    </div>
  );
}
