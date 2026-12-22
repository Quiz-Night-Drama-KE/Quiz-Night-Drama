"use client";

import { useCallback, useEffect, useRef } from "react";
import { CalendarIcon, FabPlusIcon, MailIcon, MapPinIcon, PlusIcon, UploadIcon, type AppIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { ImportDialog } from "@/features/import/ImportDialog";
import { NewNightDialog } from "@/features/nights/create/NewNightDialog";
import { InviteForm } from "@/features/users/InviteForm";
import { VenueDialog } from "@/features/venues/VenueDialog";
import type { VenueOption } from "@/lib/venues/options";

type CreateAction = "night" | "import" | "venue" | "invite";

type CreateMenuProps = {
  /** The button in the header (from 860px), or the round button in the middle of the tab bar (phones). */
  variant: "button" | "fab";
  venues: VenueOption[];
  /** Only the owner invites people. */
  canInvite: boolean;
};

/** Hands a dialog's `open` to the menu, since the menu's own items unmount when it closes. */
function Opener({ action, open, register }: Readonly<{ action: CreateAction; open: () => void; register: (action: CreateAction, open: () => void) => void }>) {
  useEffect(() => register(action, open), [action, open, register]);
  return null;
}

function CreateItem({ icon: Icon, onSelect, children }: Readonly<{ icon: AppIcon; onSelect: () => void; children: React.ReactNode }>) {
  return (
    <DropdownMenuItem onClick={onSelect} className="min-h-10 pointer-coarse:min-h-11">
      <Icon aria-hidden className="size-4.5 text-ink-600" />
      {children}
    </DropdownMenuItem>
  );
}

/**
 * "+ Create": one place to start the things a host makes. Each item opens its dialog in place, on any page.
 * Rendered twice by the layout (header button, phone FAB); CSS shows the one that fits the screen.
 */
export function CreateMenu({ variant, venues, canInvite }: Readonly<CreateMenuProps>) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openers = useRef<Partial<Record<CreateAction, () => void>>>({});
  const register = useCallback((action: CreateAction, open: () => void) => {
    openers.current[action] = open;
  }, []);
  /** Focus goes back to the trigger first, so closing the dialog lands there rather than on a menu item that's gone. */
  const start = (action: CreateAction) => () => {
    triggerRef.current?.focus();
    openers.current[action]?.();
  };
  const isFab = variant === "fab";

  return (
    <>
      <DropdownMenu>
        {isFab ? (
          <DropdownMenuTrigger
            ref={triggerRef}
            aria-label="Create"
            data-slot="primary-fab"
            render={<Button size="icon" />}
            className="fixed bottom-[calc(1.1rem+env(safe-area-inset-bottom))] left-1/2 z-25 size-14 -translate-x-1/2 min-[860px]:hidden"
          >
            <FabPlusIcon aria-hidden className="size-7" />
          </DropdownMenuTrigger>
        ) : (
          <DropdownMenuTrigger ref={triggerRef} render={<Button />} className="max-[859px]:hidden">
            <PlusIcon aria-hidden />
            Create
          </DropdownMenuTrigger>
        )}
        <DropdownMenuContent align={isFab ? "center" : "end"} side={isFab ? "top" : "bottom"} sideOffset={isFab ? 12 : 8} className="w-64">
          <CreateItem icon={MapPinIcon} onSelect={start("venue")}>
            Add venue
          </CreateItem>
          <CreateItem icon={UploadIcon} onSelect={start("import")}>
            Import past quizzes
          </CreateItem>
          {canInvite && (
            <CreateItem icon={MailIcon} onSelect={start("invite")}>
              Invite a teammate
            </CreateItem>
          )}
          <CreateItem icon={CalendarIcon} onSelect={start("night")}>
            New quiz night
          </CreateItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NewNightDialog venues={venues} renderTrigger={(open) => <Opener action="night" open={open} register={register} />} />
      <ImportDialog renderTrigger={(open) => <Opener action="import" open={open} register={register} />} />
      <VenueDialog renderTrigger={(open) => <Opener action="venue" open={open} register={register} />} />
      {canInvite && <InviteForm renderTrigger={(open) => <Opener action="invite" open={open} register={register} />} />}
    </>
  );
}
