"use client";

import Link from "next/link";
import { useRef } from "react";
import { ChevronDownIcon, LogOutIcon, SettingsIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/popovers/dropdown-menu";
import { useConfirmLeave } from "@/components/ui/unsaved-changes";
import { signOut } from "@/features/auth/actions";
import type { OrganizationChoice } from "@/features/organizations/types";
import { initialsFor, ROLE_LABELS, type Role } from "@/lib/account/identity/identity";
import { OrganizationSwitcher } from "./OrganizationSwitcher";

const SIGN_OUT_FORM_ID = "sign-out-form";

// fact: axe's label-content-name-mismatch needs visible text to be in the accessible name, so CSS draws the initials.
function Avatar({ label, size }: Readonly<{ label: string; size: "sm" | "md" }>) {
  return (
    <span
      aria-hidden
      data-initials={initialsFor(label)}
      className={
        (size === "sm"
          ? "grid size-9 place-items-center rounded-full bg-pink-100 text-[0.85rem] font-extrabold text-magenta-700"
          : "grid size-11 shrink-0 place-items-center rounded-full bg-pink-100 font-display text-base font-extrabold text-magenta-700") +
        " before:content-[attr(data-initials)]"
      }
    />
  );
}

type AccountMenuProps = { email: string; name?: string; role?: Role; organizations?: OrganizationChoice[]; activeOrgId?: string };

export function AccountMenu({ email, name, role, organizations = [], activeOrgId = "" }: Readonly<AccountMenuProps>) {
  const label = name || email;
  const confirmLeave = useConfirmLeave();
  const isConfirmed = useRef(false);
  return (
    <>
      <form
        id={SIGN_OUT_FORM_ID}
        action={signOut}
        hidden
        onSubmit={(event) => {
          if (isConfirmed.current) {
            isConfirmed.current = false;
            return;
          }
          event.preventDefault();
          const form = event.currentTarget;
          void confirmLeave().then((canLeave) => {
            if (!canLeave) return;
            isConfirmed.current = true;
            form.requestSubmit();
          });
        }}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Account: ${[name, email].filter(Boolean).join(", ")}`}
          className="group flex cursor-pointer items-center gap-1 rounded-pill p-0.5 pr-1.5 outline-none hover:bg-ink-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) data-popup-open:bg-ink-100"
        >
          <Avatar label={label} size="sm" />
          <ChevronDownIcon aria-hidden className="size-3.5 text-ink-600 transition-transform group-data-popup-open:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-72 p-0">
          {/* fact: Base UI requires a menu label to sit inside a group. */}
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex items-center gap-3 px-4 pt-4 pb-3">
              <Avatar label={label} size="md" />
              <span className="grid min-w-0 gap-0.5">
                <span className="sr-only">Signed in as</span>
                {name && <span className="truncate font-display text-base font-extrabold text-ink-900">{name}</span>}
                <span className={name ? "truncate text-sm font-normal text-ink-600" : "truncate font-bold text-ink-900"}>{email}</span>
              </span>
              {role && <Chip variant="button" className="ml-auto shrink-0">{ROLE_LABELS[role]}</Chip>}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <OrganizationSwitcher organizations={organizations} activeId={activeOrgId} />
          <DropdownMenuSeparator className="mx-0 my-0" />
          <div className="p-1.5">
            <DropdownMenuItem render={<Link href="/account" />}>
              <SettingsIcon aria-hidden className="size-4.5 text-ink-600" />
              Account settings
            </DropdownMenuItem>
          </div>
          <DropdownMenuSeparator className="mx-0 my-0" />
          <div className="p-1.5">
            <DropdownMenuItem
              nativeButton
              closeOnClick={false}
              className="text-danger focus:bg-danger-bg focus:text-danger"
              render={<button type="submit" form={SIGN_OUT_FORM_ID} className="w-full cursor-pointer" />}
            >
              <LogOutIcon aria-hidden className="size-4.5" />
              Sign out
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
