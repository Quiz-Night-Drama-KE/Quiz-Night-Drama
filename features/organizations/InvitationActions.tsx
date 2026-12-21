"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { respondToInvitation } from "./actions";

/** Accept (joins and switches to the organization) or Decline. */
export function InvitationActions({ invitationId, organizationName }: Readonly<{ invitationId: string; organizationName: string }>) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const respond = (accept: boolean) => startTransition(async () => setError((await respondToInvitation(invitationId, accept)).error ?? ""));
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={isPending} onClick={() => respond(true)}>
          Join {organizationName}
        </Button>
        <ConfirmDialog
          trigger={
            <Button size="sm" variant="destructive" disabled={isPending}>
              Decline
            </Button>
          }
          title={`Decline the invitation to ${organizationName}?`}
          description="The invitation link stops working. Ask the owner to send a new one if you change your mind."
          confirmLabel="Decline invitation"
          onConfirm={async () => ({ error: (await respondToInvitation(invitationId, false)).error })}
        />
      </div>
      <FormMessage>{error}</FormMessage>
    </div>
  );
}
