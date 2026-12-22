"use client";

import { useState } from "react";
import { OrganizationIcon, UserIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { TextField } from "@/components/ui/fields/form-fields";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { avatarFor } from "@/lib/account/avatar";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import type { DeletionImpact } from "@/lib/account/members";
import { updateDisplayName } from "./actions";
import { DeleteOrganization, OrganizationSettings } from "./OrganizationSettings";
import { SecuritySettings } from "./SecuritySettings";
import { CardForm, SettingsGroup, SettingsSection, useDirtyForm } from "./SettingsLayout";

type AccountFormsProps = {
  displayName: string;
  email: string;
  /** An email change waiting for its confirmation links. */
  pendingEmail?: string;
  /** Where the host just came from: one of the two change-email links ("half"), or the last one ("done"). */
  emailChangeStep?: "half" | "done";
  organizationName: string;
  role: Role;
  deletionImpact?: DeletionImpact;
  /** For the same team avatar as on the Team page. */
  userId: string;
  hasPassword: boolean;
  usesGoogle: boolean;
};

const JUMP_LINKS = [
  ["profile", "Profile"],
  ["organization", "Organization"],
  ["email", "Email"],
  ["security", "Password"],
] as const;

export function AccountForms({ displayName, email, pendingEmail, emailChangeStep, organizationName, role, deletionImpact, userId, hasPassword, usesGoogle }: Readonly<AccountFormsProps>) {
  const name = useDirtyForm(updateDisplayName);
  const [nameValue, setNameValue] = useState(displayName);
  // The name as last saved: Save is only on when the field holds a different, non-empty name.
  const [saved, setSaved] = useState({ name: displayName.trim(), count: name.state.savedCount ?? 0 });
  if ((name.state.savedCount ?? 0) !== saved.count) setSaved({ name: nameValue.trim(), count: name.state.savedCount ?? 0 });
  const canSaveName = name.isDirty && nameValue.trim() !== "" && nameValue.trim() !== saved.name;

  return (
    <div className="grid">
      {/* Who's signed in, and where: the summary people check first. */}
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-5">
        <TeamAvatar {...avatarFor(userId)} className="size-16 shrink-0 ring-[2.5px] ring-ink-900" />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="truncate font-display text-xl font-extrabold">
            {nameValue || "Add your name"}
          </p>
          <p className="truncate text-ink-600">{email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <OrganizationIcon aria-hidden className="size-4 text-ink-600" />
          <span className="font-bold">{organizationName}</span>
          <Chip variant={role === "host" ? "default" : "button"}>
            {ROLE_LABELS[role]}
          </Chip>
        </div>
      </div>

      {/* Laptops: jump straight to a section. Phones scroll; the list would only add height there. */}
      <nav aria-label="On this page" className="mb-6 hidden flex-wrap gap-x-5 gap-y-1 text-sm font-bold min-[860px]:flex">
        {[...JUMP_LINKS, ...(role === "owner" ? [["danger", "Danger zone"] as const] : [])].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-sm text-indigo-700 underline-offset-3 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
            {label}
          </a>
        ))}
      </nav>

      <div className="grid gap-6">
        <SettingsGroup
          id="account-details"
          title="Account details"
          description="Your name and organization."
        >
          <SettingsSection
            id="profile"
            icon={UserIcon}
            title="Profile"
            description="How you appear to your team."
          >
            <CardForm
              action={name.formAction}
              state={name.state}
              isPending={name.isPending}
              isDirty={canSaveName}
              hint="Up to 80 characters."
              submitLabel="Save"
              pendingLabel="Saving…"
            >
              <TextField
                id="account-name"
                name="display_name"
                label="Name"
                autoComplete="name"
                maxLength={80}
                placeholder="e.g. Imali Kenyani"
                value={nameValue}
                onChange={(event) => {
                  setNameValue(event.target.value);
                  name.markDirty();
                }}
              />
            </CardForm>
          </SettingsSection>
          <OrganizationSettings organizationName={organizationName} role={role} />
        </SettingsGroup>

        <SettingsGroup
          id="sign-in"
          title="Security"
          description="How you sign in."
        >
          <SecuritySettings email={email} pendingEmail={pendingEmail} emailChangeStep={emailChangeStep} hasPassword={hasPassword} usesGoogle={usesGoogle} />
        </SettingsGroup>

        {/* Last and set apart: the one action that can't be undone. */}
        {role === "owner" && (
          <SettingsGroup id="danger" title="Danger zone" description="This can’t be undone.">
            <DeleteOrganization organizationName={organizationName} deletionImpact={deletionImpact} />
          </SettingsGroup>
        )}
      </div>
    </div>
  );
}
