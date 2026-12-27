import { connection } from "next/server";
import { listVenues } from "@/features/nights/queries";
import { manageableRoles } from "@/lib/account/members/members";
import { getHost } from "@/lib/auth/host";
import { HelpButton } from "./HelpButton";
import { getSetupProgress } from "./queries";

/**
 * The help button for the signed-in host, with their organization's setup checklist until it's hidden.
 * With all four steps done it says "You're all set" until closed, which hides it for good.
 */
export async function CurrentHelpButton({ className }: Readonly<{ className?: string }>) {
  await connection();
  const [host, progress] = await Promise.all([getHost(), getSetupProgress()]);
  if (!host) return null;
  const setup =
    progress && !progress.isDismissed ? { state: progress.state, venues: await listVenues(), canInvite: manageableRoles(host.role).length > 0 } : null;
  return <HelpButton userId={host.userId} setup={setup} className={className} />;
}
