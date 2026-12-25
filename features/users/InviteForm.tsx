"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { TextField } from "@/components/ui/fields/form-fields";
import { Notice } from "@/components/ui/feedback/notice";
import { useFormDirty, useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { inviteMember, type InviteState } from "./inviteActions";

/**
 * The email field and send button inside the invite dialog. A fresh form each time it opens. Once an invitation
 * goes out, onSent closes the dialog with its message; errors (an unsent email included) keep it open.
 */
function InviteFields({ onSent }: Readonly<{ onSent: (message: string) => void }>) {
  const [state, formAction, isPending] = useActionState<InviteState, FormData>(inviteMember, {});
  const formRef = useRef<HTMLFormElement>(null);
  // The email error belongs to one result: editing the field clears it, a new result brings the next.
  const [editedFor, setEditedFor] = useState<InviteState>();
  const emailError = editedFor === state ? undefined : state.errors?.email;
  useUnsavedChanges(useFormDirty(formRef, { resetKey: state.sentCount ?? 0 }));
  useEffect(() => {
    if (state.message && !state.error) onSent(state.message);
  }, [state, onSent]);
  return (
    // A new key after each send clears the field, ready for the next person.
    <form ref={formRef} key={state.sentCount ?? 0} action={formAction} noValidate className="grid gap-4">
      <TextField id="invite-email" name="email" label="Email address" type="email" inputMode="email" autoComplete="off" placeholder="name@example.com" autoFocus required error={emailError} onChange={() => setEditedFor(state)} />
      <FormMessage>{state.error}</FormMessage>
      <DialogFooter>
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
  const [sentMessage, setSentMessage] = useState("");
  useEffect(() => {
    if (!sentMessage) return;
    const timer = setTimeout(() => setSentMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [sentMessage]);
  const sent = useCallback((message: string) => {
    setIsOpen(false);
    setSentMessage(message);
  }, []);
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
          <InviteFields key={formKey} onSent={sent} />
        </DialogContent>
      </Dialog>
      {/* The dialog closes once an invitation goes out, so the confirmation shows here for a few seconds. */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-4 z-50 flex justify-center">
        {sentMessage && (
          <Notice tone="success" className="pointer-events-auto max-w-md bg-white shadow-lg motion-safe:animate-in motion-safe:slide-in-from-bottom-2">
            {sentMessage}
          </Notice>
        )}
      </div>
    </>
  );
}
