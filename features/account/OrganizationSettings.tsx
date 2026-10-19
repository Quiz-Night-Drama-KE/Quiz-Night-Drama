"use client";

import { OrganizationIcon, Trash2Icon, WarningIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import { type DeletionImpact, deletionWarning } from "@/lib/account/members";
import { cn } from "@/lib/utils";
import { deleteOrganization, updateOrganizationName } from "./actions";
import { CardForm, SettingsSection, useDirtyForm } from "./SettingsLayout";

type OrganizationSettingsProps = { organizationName: string; role: Role; deletionImpact?: DeletionImpact };

/** Renaming the organization, and (for owners and admins) deleting it. */
export function OrganizationSettings({ organizationName, role, deletionImpact }: Readonly<OrganizationSettingsProps>) {
  const organization = useDirtyForm(updateOrganizationName);
  const isManager = role !== "host";
  return (
    <>
      <SettingsSection id="organization" icon={OrganizationIcon} title="Organization" description="Your quiz business. Everything you plan and run belongs to it.">
        <CardForm
          action={organization.formAction}
          state={organization.state}
          isPending={organization.isPending}
          isDirty={organization.isDirty && isManager}
          hint={isManager ? "Shown to your hosts." : "Only an owner or admin can rename the organization."}
          submitLabel="Save"
          pendingLabel="Saving…"
        >
          <Field>
            <FieldLabel htmlFor="account-org">Organization name</FieldLabel>
            <FieldDescription id="account-org-hint" className={cn(isManager && "sr-only")}>
              Only an owner or admin can change this.
            </FieldDescription>
            <Input
              id="account-org"
              name="name"
              defaultValue={organizationName}
              maxLength={120}
              readOnly={!isManager}
              aria-describedby="account-org-hint"
              className={cn(!isManager && "bg-ink-50 text-ink-600")}
              onChange={organization.markDirty}
            />
          </Field>
          <p className="flex items-center gap-2 text-sm text-ink-600">
            Your role: <Chip variant={isManager ? "button" : "default"}>{ROLE_LABELS[role]}</Chip>
          </p>
        </CardForm>
      </SettingsSection>
      {role === "owner" && (
        <SettingsSection id="delete-organization" icon={WarningIcon} title="Delete organization" description="Only the owner can do this. It permanently removes the organization, everything in it, and its members.">
          <div className="grid gap-3 rounded-lg border border-red-200 bg-white p-4 min-[860px]:p-5">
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
      )}
    </>
  );
}
