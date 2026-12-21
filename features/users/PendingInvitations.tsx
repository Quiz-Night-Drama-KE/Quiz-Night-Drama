"use client";

import { useTransition, useState } from "react";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import { formatLongDate } from "@/lib/nights/dates";
import { cancelInvitation, inviteMember } from "./inviteActions";

export type Invitation = { id: string; email: string; role: Role; expiresAt: string };

/** Invitations not yet accepted, with Resend and Cancel for people who can manage that role. */
export function PendingInvitations({ invitations, manageable }: Readonly<{ invitations: Invitation[]; manageable: Role[] }>) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ error?: string; message?: string }>({});
  const pager = usePagination(invitations);
  if (!invitations.length) return null;

  const resend = (invitation: Invitation) =>
    startTransition(async () => {
      const formData = new FormData();
      formData.set("email", invitation.email);
      setFeedback(await inviteMember({}, formData));
    });
  const cancel = async (invitation: Invitation) => {
    const result = await cancelInvitation(invitation.id);
    setFeedback(result);
    return result;
  };

  return (
    <section aria-labelledby="pending-heading" className="grid gap-2">
      <h2 id="pending-heading" className="font-display text-lg font-extrabold">
        Waiting to accept ({invitations.length})
      </h2>
      <ul className="divide-y divide-ink-100 rounded-lg border border-ink-200 bg-white">
        {pager.pageItems.map((invitation) => (
          <li key={invitation.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="grid min-w-0 flex-1 gap-0.5">
              <p className="truncate font-bold">{invitation.email}</p>
              <p className="text-sm text-ink-600">Expires {formatLongDate(invitation.expiresAt.slice(0, 10))}</p>
            </div>
            <Chip variant={invitation.role === "admin" ? "button" : "default"}>{ROLE_LABELS[invitation.role]}</Chip>
            {manageable.includes(invitation.role) && (
              <span className="flex gap-1">
                <Button variant="outline" size="sm" disabled={isPending} onClick={() => resend(invitation)}>
                  Resend
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button variant="destructive" size="sm" disabled={isPending} aria-label={`Cancel invitation for ${invitation.email}`}>
                      Cancel invitation
                    </Button>
                  }
                  title={`Cancel the invitation for ${invitation.email}?`}
                  description="The invitation link stops working. You can send a new invitation later."
                  confirmLabel="Cancel invitation"
                  onConfirm={() => cancel(invitation)}
                />
              </span>
            )}
          </li>
        ))}
      </ul>
      <PaginationFor pager={pager} label="invitations" />
      <FormMessage>{feedback.error}</FormMessage>
      {feedback.message && (
        <p role="status" className="text-sm font-bold text-success">
          {feedback.message}
        </p>
      )}
    </section>
  );
}
