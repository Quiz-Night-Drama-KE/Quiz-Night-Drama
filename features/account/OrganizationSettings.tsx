"use client";

import { OrganizationIcon, Trash2Icon, WarningIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { TextField } from "@/components/ui/fields/form-fields";
import { Notice } from "@/components/ui/feedback/notice";
import type { Role } from "@/lib/account/identity";
import { type DeletionImpact, deletionWarning } from "@/lib/account/members";
import { deleteOrganization, updateOrganizationName } from "./actions";
import { CardForm, SettingsSection, useDirtyForm } from "./SettingsLayout";

type OrganizationSettingsProps = { organizationName: string; role: Role };

/** The organization's name: a form for owners and admins, plain text for hosts. */
export function OrganizationSettings({ organizationName, role }: Readonly<OrganizationSettingsProps>) {
  const organization = useDirtyForm(updateOrganizationName);
  const isManager = role !== "host";
  if (!isManager) {
    // Hosts can't rename it, so they get the name and who can change it, not a form they can't use.
    return (
      <SettingsSection id="organization" icon={OrganizationIcon} title="Organization" description="Everything you plan and run belongs to it.">
        <div className="grid gap-1 rounded-lg border border-ink-200 bg-white p-4 min-[860px]:p-5">
          <p className="font-bold">{organizationName}</p>
          <p className="text-sm text-ink-600">Only an owner or admin can rename it.</p>
        </div>
      </SettingsSection>
    );
  }
  return (
    <SettingsSection id="organization" icon={OrganizationIcon} title="Organization" description="Everything you plan and run belongs to it.">
      <CardForm
        action={organization.formAction}
        state={organization.state}
        isPending={organization.isPending}
        isDirty={organization.isDirty}
        hint="Shown to everyone in your organization."
        submitLabel="Save"
        pendingLabel="Saving…"
      >
        <TextField id="account-org" name="name" label="Organization name" defaultValue={organizationName} maxLength={120} onChange={organization.markDirty} />
      </CardForm>
    </SettingsSection>
  );
}

/** The owner's Danger zone, last on the page: delete the organization and everything in it. */
export function DeleteOrganization({ organizationName, deletionImpact }: Readonly<{ organizationName: string; deletionImpact?: DeletionImpact }>) {
  return (
        <SettingsSection id="delete-organization" icon={WarningIcon} title="Delete organization" description="Permanently removes the organization, everything in it, and its members.">
          <div className="grid gap-3 rounded-lg border border-danger/30 bg-white p-4 min-[860px]:p-5">
            <p className="text-[0.95rem]">
              All quiz nights, questions, venue history, live games, teams and answers, and uploaded images are deleted straight away. This can’t be undone.
            </p>
            {deletionImpact && (
              <Notice tone="danger" title="Members will be deleted">
                {deletionWarning(deletionImpact)}
              </Notice>
            )}
            <ConfirmDialog
              trigger={
                <Button variant="destructive" className="justify-self-start">
                  <Trash2Icon aria-hidden />
                  Delete organization
                </Button>
              }
              title={`Delete ${organizationName}?`}
              description={`Everything in ${organizationName} is deleted. ${deletionImpact ? deletionWarning(deletionImpact) : ""} You can’t undo this.`}
              confirmLabel="Delete organization"
              typeToConfirm={organizationName}
              onConfirm={() => deleteOrganization(organizationName)}
            />
          </div>
        </SettingsSection>
  );
}
