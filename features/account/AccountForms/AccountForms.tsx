"use client";

import { useState } from "react";
import { OrganizationIcon, UserIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { TextField } from "@/components/ui/fields/form-fields";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { avatarFor } from "@/lib/account/avatar";
import { ROLE_LABELS, type Role } from "@/lib/account/identity/identity";
import type { DeletionImpact } from "@/lib/account/members/members";
import { updateDisplayName } from "../actions";
import { DeleteOrganization, OrganizationSettings } from "../OrganizationSettings";
import { SecuritySettings } from "../SecuritySettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/navigation/tabs";
import { CardForm, SettingsSection, useDirtyForm } from "../SettingsLayout";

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
  /** The tab to open on, from ?tab= (an email change link opens Sign-in). */
  initialTab?: AccountTab;
};

export type AccountTab = "profile" | "sign-in" | "danger";

export function AccountForms({ displayName, email, pendingEmail, emailChangeStep, organizationName, role, deletionImpact, userId, hasPassword, usesGoogle, initialTab }: Readonly<AccountFormsProps>) {
  const [tab, setTab] = useState<AccountTab>(initialTab === "danger" && role !== "owner" ? "profile" : (initialTab ?? (emailChangeStep ? "sign-in" : "profile")));
  /** Keeps the tab in the address, so Back, refresh and shared links land on it, without loading the page again. */
  const chooseTab = (next: AccountTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  };
  const name = useDirtyForm(updateDisplayName);
  const [nameValue, setNameValue] = useState(displayName);
  // The name as last saved: Save is only on when the field holds a different, non-empty name.
  const [saved, setSaved] = useState({ name: displayName.trim(), count: name.state.savedCount ?? 0 });
  if ((name.state.savedCount ?? 0) !== saved.count) setSaved({ name: nameValue.trim(), count: name.state.savedCount ?? 0 });
  const canSaveName = name.isDirty && nameValue.trim() !== "" && nameValue.trim() !== saved.name;

  return (
    <div className="grid">
      {/* Who's signed in, and where: the summary people check first. */}
      <div className="mb-6 grid gap-3 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:flex min-[860px]:items-center min-[860px]:gap-4 min-[860px]:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3 min-[860px]:gap-4">
          <TeamAvatar {...avatarFor(userId)} className="size-14 shrink-0 ring-[2.5px] ring-ink-900 min-[860px]:size-16" />
          <div className="grid min-w-0 flex-1 gap-0.5">
            <p className="font-display text-xl font-extrabold wrap-break-word">{nameValue || "Add your name"}</p>
            <p className="text-ink-600 wrap-anywhere">{email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-ink-200 pt-3 text-sm min-[860px]:border-t-0 min-[860px]:pt-0">
          <OrganizationIcon aria-hidden className="size-4 shrink-0 text-ink-600" />
          <span className="min-w-0 font-bold wrap-break-word">{organizationName}</span>
          <Chip variant="button">{ROLE_LABELS[role]}</Chip>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(next) => chooseTab(next as AccountTab)}>
        <TabsList aria-label="Account settings" className="mb-6">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="sign-in">Authentication</TabsTrigger>
          {role === "owner" && <TabsTrigger value="danger">Danger zone</TabsTrigger>}
        </TabsList>
        {/* Panels stay mounted, so switching tabs never loses what's been typed. */}
        <TabsContent value="profile" keepMounted>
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
                required
                error={name.errorFor("display_name")}
                autoComplete="name"
                maxLength={80}
                placeholder="e.g. Imali Kenyani"
                value={nameValue}
                onChange={(event) => {
                  setNameValue(event.target.value);
                  name.markDirty("display_name");
                }}
              />
            </CardForm>
          </SettingsSection>
          <OrganizationSettings organizationName={organizationName} />
        </TabsContent>

        <TabsContent value="sign-in" keepMounted>
          <SecuritySettings email={email} pendingEmail={pendingEmail} emailChangeStep={emailChangeStep} hasPassword={hasPassword} usesGoogle={usesGoogle} />
        </TabsContent>

        {/* Its own tab, set apart: the one action that can't be undone. */}
        {role === "owner" && (
          <TabsContent value="danger">
            <DeleteOrganization organizationName={organizationName} deletionImpact={deletionImpact} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
