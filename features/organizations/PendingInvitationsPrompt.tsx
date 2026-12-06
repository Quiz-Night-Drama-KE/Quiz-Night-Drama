import { connection } from "next/server";
import { getHost } from "@/lib/auth/host";
import { InvitationsDialog } from "./InvitationsDialog";
import { listMyInvitations } from "./queries";

/** Invitations waiting for someone who already has an account: a pop-up on any page, not a banner. */
export async function PendingInvitationsPrompt() {
  await connection();
  const host = await getHost();
  if (!host) return null;
  const invitations = await listMyInvitations(host.supabase);
  if (!invitations.length) return null;
  return <InvitationsDialog invitations={invitations} />;
}
