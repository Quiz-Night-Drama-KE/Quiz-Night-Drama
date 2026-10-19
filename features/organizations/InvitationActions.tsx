"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/features/auth/FormMessage";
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
        <Button size="sm" variant="ghost" disabled={isPending} onClick={() => respond(false)}>
          Decline
        </Button>
      </div>
      <FormMessage>{error}</FormMessage>
    </div>
  );
}
