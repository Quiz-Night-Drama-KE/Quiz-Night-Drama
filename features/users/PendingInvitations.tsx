"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EllipsisIcon, MailIcon, XIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { ListPanel } from "@/components/ui/layout/list-panel";
import { PaginationFor, usePagination } from "@/components/ui/navigation/pagination";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { ROLE_LABELS, type Role } from "@/lib/account/identity";
import { formatLongDate } from "@/lib/nights/dates";
import { cancelInvitation, inviteMember } from "./inviteActions";

export type Invitation = { id: string; email: string; role: Role; expiresAt: string };

type Feedback = { error?: string; message?: string };

function InvitationRow({ invitation, canManage, now }: Readonly<{ invitation: Invitation; canManage: boolean; now: string }>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isConfirming, setIsConfirming] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>({});
  const isExpired = invitation.expiresAt <= now;
  const resend = () =>
    startTransition(async () => {
      const formData = new FormData();
      formData.set("email", invitation.email);
      const result = await inviteMember({}, formData);
      setFeedback(result);
      // A fresh link for another seven days: show its new date, or clear Expired.
      if (!result.error) router.refresh();
    });
  return (
    <li className="grid gap-1 px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="font-bold [overflow-wrap:anywhere]">{invitation.email}</p>
          <p className="text-sm text-ink-600">{isExpired ? "This invitation has expired. Send it again to give them a new link." : `Link works until ${formatLongDate(invitation.expiresAt.slice(0, 10))}`}</p>
        </div>
        {isExpired ? <Chip variant="warning">Expired</Chip> : <Chip variant={invitation.role === "admin" ? "button" : "default"}>{ROLE_LABELS[invitation.role]}</Chip>}
        {canManage && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for the invitation to ${invitation.email}`} disabled={isPending} />}>
              <EllipsisIcon aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              <DropdownMenuItem onClick={resend}>
                <MailIcon aria-hidden />
                Send again
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => setIsConfirming(true)}>
                <XIcon aria-hidden />
                Cancel invitation
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <FormMessage>{feedback.error}</FormMessage>
      {feedback.message && (
        <p role="status" className="text-sm font-bold text-success">
          {feedback.message}
        </p>
      )}
      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Cancel the invitation for ${invitation.email}?`}
        description="The invitation link stops working. You can send a new invitation later."
        confirmLabel="Cancel invitation"
        onConfirm={async () => {
          const result = await cancelInvitation(invitation.id);
          setFeedback(result);
          return result;
        }}
      />
    </li>
  );
}

/** People invited who haven't joined yet, expired invitations included, with Send again and Cancel in a menu. */
export function PendingInvitations({ invitations, manageable }: Readonly<{ invitations: Invitation[]; manageable: Role[] }>) {
  const pager = usePagination(invitations);
  // One clock for the whole list, so every row agrees on what has expired.
  const [now] = useState(() => new Date().toISOString());
  if (!invitations.length) return null;
  return (
    <section aria-labelledby="invited-heading" className="grid gap-2">
      <h2 id="invited-heading" className="font-display text-lg font-extrabold">
        Invited <span className="font-sans text-base font-normal text-ink-600">{invitations.length}</span>
      </h2>
      <ListPanel label="Invitations">
        {pager.pageItems.map((invitation) => (
          <InvitationRow key={invitation.id} invitation={invitation} canManage={manageable.includes(invitation.role)} now={now} />
        ))}
      </ListPanel>
      <PaginationFor pager={pager} label="invitations" />
    </section>
  );
}
