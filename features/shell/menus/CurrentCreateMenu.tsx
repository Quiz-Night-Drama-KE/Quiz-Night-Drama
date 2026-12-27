import { connection } from "next/server";
import { listVenues } from "@/features/nights/queries";
import { manageableRoles } from "@/lib/account/members/members";
import { getHost } from "@/lib/auth/host";
import { CreateMenu } from "./CreateMenu";

/** The signed-in host's Create menu: their venues for the night form, and Invite only for the owner. */
export async function CurrentCreateMenu({ variant }: Readonly<{ variant: "button" | "fab" }>) {
  await connection();
  const host = await getHost();
  if (!host) return null;
  return <CreateMenu variant={variant} venues={await listVenues()} canInvite={manageableRoles(host.role).length > 0} />;
}
