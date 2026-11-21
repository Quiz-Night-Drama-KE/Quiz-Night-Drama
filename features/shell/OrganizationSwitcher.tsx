"use client";

import { useTransition } from "react";
import { Chip } from "@/components/ui/badge";
import { useConfirmLeave } from "@/components/ui/unsaved-changes";
import { DropdownMenuGroup, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { switchOrganization } from "@/features/organizations/actions";
import type { OrganizationChoice } from "@/features/organizations/types";
import { ROLE_LABELS } from "@/lib/account/identity";

/** "Switch organization" in the avatar menu, for people in more than one. */
export function OrganizationSwitcher({ organizations, activeId }: Readonly<{ organizations: OrganizationChoice[]; activeId: string }>) {
  const [isPending, startTransition] = useTransition();
  const confirmLeave = useConfirmLeave();
  if (organizations.length < 2) return null;
  return (
    <>
      <DropdownMenuSeparator className="mx-0 my-0" />
      <DropdownMenuGroup className="p-1.5">
        <DropdownMenuLabel className="px-2.5 pt-1 pb-1.5 text-xs font-bold tracking-wide text-ink-600 uppercase">Switch organization</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={activeId}
          onValueChange={(orgId: string) => {
            if (orgId === activeId) return;
            void confirmLeave().then((canLeave) => canLeave && startTransition(async () => void (await switchOrganization(orgId))));
          }}
        >
          {organizations.map((organization) => (
            <DropdownMenuRadioItem key={organization.id} value={organization.id} disabled={isPending} closeOnClick>
              <span className="min-w-0 flex-1 truncate">{organization.name}</span>
              <Chip variant={organization.role === "host" ? "default" : "button"}>{ROLE_LABELS[organization.role]}</Chip>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuGroup>
    </>
  );
}
