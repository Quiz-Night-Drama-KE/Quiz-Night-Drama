"use client";

import { useActionState, useRef, useState } from "react";
import { CheckIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/form-fields";
import { useFormDirty, useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import { inviteMember, type InviteState } from "./inviteActions";

/** The email field and send button inside the invite dialog. A fresh form each time it opens. */
function InviteFields() {
  const [state, formAction, isPending] = useActionState<InviteState, FormData>(inviteMember, {});
  const formRef = useRef<HTMLFormElement>(null);
  useUnsavedChanges(useFormDirty(formRef, { resetKey: state.sentCount ?? 0 }));
  return (
    // A new key after each send clears the field, ready for the next person.
    <form ref={formRef} key={state.sentCount ?? 0} action={formAction} noValidate className="grid gap-4">
      <TextField id="invite-email" name="email" label="Email address" type="email" inputMode="email" autoComplete="off" placeholder="name@example.com" autoFocus />
      <FormMessage>{state.error}</FormMessage>
      {state.message && (
        <p role="status" className="flex items-center gap-1.5 text-sm font-bold text-success">
          <CheckIcon aria-hidden className="size-4" />
          {state.message}
        </p>
      )}
      <DialogFooter className="justify-end">
        <DialogClose render={<Button variant="outline" type="button" />}>Done</DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Sending…" : "Send invite"}
        </Button>
      </DialogFooter>
    </form>
  );
}

type InviteFormProps = {
  /** Replaces the default button, e.g. with a menu item; call `open` to start. */
  renderTrigger?: (open: () => void) => React.ReactNode;
};

/** "Invite someone" button that opens a dialog (a bottom sheet on phones). Invited people join as admins. */
export function InviteForm({ renderTrigger }: Readonly<InviteFormProps> = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const open = () => {
    setFormKey((key) => key + 1);
    setIsOpen(true);
  };
  return (
    <>
      {renderTrigger ? (
        renderTrigger(open)
      ) : (
        <Button onClick={open}>
          <PlusIcon aria-hidden />
          Invite someone
        </Button>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(520px,calc(100vw-1.5rem))]">
          <DialogTitle>Invite someone</DialogTitle>
          <DialogDescription className="-mt-2 text-ink-600">
            They’ll get an email to join as an admin: they can plan and run quiz nights. Invitations expire after 7 days.
          </DialogDescription>
          <InviteFields key={formKey} />
        </DialogContent>
      </Dialog>
    </>
  );
}
