"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { ROLE_LABELS } from "@/lib/account/identity/identity";
import { InvitationActions } from "./InvitationActions";
import type { PendingInvitation } from "./types";

/** Invitations waiting for someone who already has an account, as a pop-up. "Later" closes it until the next visit. */
export function InvitationsDialog({ invitations }: Readonly<{ invitations: PendingInvitation[] }>) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="grid gap-4">
        <DialogTitle>{invitations.length === 1 ? "You’re invited" : `You have ${invitations.length} invitations`}</DialogTitle>
        <DialogDescription>You can switch between organizations from your avatar menu.</DialogDescription>
        <ul className="grid gap-4">
          {invitations.map((invitation) => (
            <li key={invitation.id} className="grid gap-2 rounded-lg bg-ink-50 p-4">
              <p>
                <b>{invitation.invitedBy}</b> invited you to <b>{invitation.organizationName}</b> as {ROLE_LABELS[invitation.role].toLowerCase()}.
              </p>
              <InvitationActions invitationId={invitation.id} organizationName={invitation.organizationName} />
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Later
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
