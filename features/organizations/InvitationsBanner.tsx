import { connection } from "next/server";
import { Notice } from "@/components/ui/notice";
import { ROLE_LABELS } from "@/lib/account/identity";
import { getHost } from "@/lib/auth/host";
import { InvitationActions } from "./InvitationActions";
import { listMyInvitations } from "./queries";

/** Invitations waiting for someone who already has an account, shown at the top of every page. */
export async function InvitationsBanner() {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const invitations = await listMyInvitations(host.supabase);
  if (!invitations.length) return null;
  return (
    <div className="mb-5 grid gap-2">
      {invitations.map((invitation) => (
        <Notice key={invitation.id} tone="info" title={`${invitation.invitedBy} invited you to ${invitation.organizationName}`}>
          <p className="mb-2">
            You’d join as {ROLE_LABELS[invitation.role].toLowerCase()}. You can switch between organizations from your avatar menu.
          </p>
          <InvitationActions invitationId={invitation.id} organizationName={invitation.organizationName} />
        </Notice>
      ))}
    </div>
  );
}
