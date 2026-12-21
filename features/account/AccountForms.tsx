"use client";

import { useState } from "react";
import { OrganizationIcon, UserIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { TextField } from "@/components/ui/fields/form-fields";
import { initialsFor, ROLE_LABELS, type Role } from "@/lib/account/identity";
import type { DeletionImpact } from "@/lib/account/members";
import { updateDisplayName } from "./actions";
import { OrganizationSettings } from "./OrganizationSettings";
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
};

export function AccountForms({ displayName, email, pendingEmail, emailChangeStep, organizationName, role, deletionImpact }: Readonly<AccountFormsProps>) {
  const name = useDirtyForm(updateDisplayName);
  const [nameValue, setNameValue] = useState(displayName);
  // The name as last saved: Save is only on when the field holds a different, non-empty name.
  const [saved, setSaved] = useState({ name: displayName.trim(), count: name.state.savedCount ?? 0 });
  if ((name.state.savedCount ?? 0) !== saved.count) setSaved({ name: nameValue.trim(), count: name.state.savedCount ?? 0 });
  const canSaveName = name.isDirty && nameValue.trim() !== "" && nameValue.trim() !== saved.name;

  return (
    <div className="grid max-w-260">
      {/* Who's signed in, and where: the summary people check first. */}
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-5">
        <span
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-full bg-pink-100 font-display text-2xl font-extrabold text-magenta-700"
        >
          {initialsFor(nameValue || email)}
        </span>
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

      <div className="grid gap-6">
        <SettingsGroup
          id="account-details"
          title="Account details"
          description="Who you are and the quiz business you work in."
        >
          <SettingsSection
            id="profile"
            icon={UserIcon}
            title="Profile"
            description="How you appear to other members of your organization."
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
          <OrganizationSettings
            organizationName={organizationName}
            role={role}
            deletionImpact={deletionImpact}
          />
        </SettingsGroup>

        <SettingsGroup
          id="security"
          title="Security"
          description="How you log in. Keep these up to date so you never lose access."
        >
          <SecuritySettings email={email} pendingEmail={pendingEmail} emailChangeStep={emailChangeStep} />
        </SettingsGroup>
      </div>
    </div>
  );
}
