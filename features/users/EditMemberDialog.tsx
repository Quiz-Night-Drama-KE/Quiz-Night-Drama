"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { TextField } from "@/components/ui/fields/form-fields";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { UnsavedChanges } from "@/components/ui/unsaved-changes";
import { updateMemberName } from "./actions";

type EditMemberDialogProps = { userId: string; email: string; name: string; open: boolean; onOpenChange: (open: boolean) => void };

/** The owner edits a member's name. Their email is shown but only they can change it. */
export function EditMemberDialog({ userId, email, name, open: isOpen, onOpenChange: setIsOpen }: Readonly<EditMemberDialogProps>) {
  const [value, setValue] = useState(name);
  const [fieldError, setFieldError] = useState("");
  const [formError, setFormError] = useState("");
  const [isPending, startTransition] = useTransition();
  const save = () =>
    startTransition(async () => {
      const result = await updateMemberName(userId, value);
      setFieldError(result.errors?.name ?? "");
      setFormError(result.error ?? "");
      if (result.error || result.errors) return;
      setIsOpen(false);
    });
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          setValue(name);
          setFieldError("");
          setFormError("");
        }
      }}
    >
      <DialogContent className="min-[860px]:w-[min(480px,calc(100vw-1.5rem))]">
        <UnsavedChanges isDirty={value.trim() !== name.trim()} />
        <DialogTitle>Edit name</DialogTitle>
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
          <TextField id={`member-name-${userId}`} label="Name" maxLength={80} autoComplete="off" value={value} required error={fieldError} onChange={(event) => {
              setValue(event.target.value);
              setFieldError("");
            }} />
          <FormMessage>{formError}</FormMessage>
          <DialogFooter>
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
