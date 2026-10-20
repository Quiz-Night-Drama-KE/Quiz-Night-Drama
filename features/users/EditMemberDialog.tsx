"use client";

import { useState, useTransition } from "react";
import { PencilIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/features/auth/FormMessage";
import { updateMemberName } from "./actions";

type EditMemberDialogProps = { userId: string; email: string; name: string };

/** The owner edits a member's name. Their email is shown but only they can change it. */
export function EditMemberDialog({ userId, email, name }: Readonly<EditMemberDialogProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const [value, setValue] = useState(name);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const save = () =>
    startTransition(async () => {
      const result = await updateMemberName(userId, value);
      if (result.error) return setError(result.error);
      setIsOpen(false);
    });
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          setValue(name);
          setError("");
        }
      }}
    >
      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${name || email}`} title="Edit details" onClick={() => setIsOpen(true)}>
        <PencilIcon aria-hidden />
      </Button>
      <DialogContent className="min-[860px]:w-[min(480px,calc(100vw-1.5rem))]">
        <DialogTitle>Edit details</DialogTitle>
        <DialogDescription className="-mt-2 text-ink-600">
          {email} signs in with this email. Only they can change it, from their own account settings.
        </DialogDescription>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <Field>
            <FieldLabel htmlFor={`member-name-${userId}`}>Name</FieldLabel>
            <Input id={`member-name-${userId}`} maxLength={80} autoComplete="off" value={value} onChange={(event) => setValue(event.target.value)} />
          </Field>
          <FormMessage>{error}</FormMessage>
          <DialogFooter className="justify-end">
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={isPending || !value.trim() || value.trim() === name}>
              {isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
