import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice } from "@/components/ui/feedback/notice";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";
import { InviteForm } from "@/features/users/InviteForm";
import { MemberList } from "@/features/users/MemberList";
import { PendingInvitations } from "@/features/users/PendingInvitations";
import { listInvitations, listMembers } from "@/features/users/queries";
import { manageableRoles } from "@/lib/account/members";
import { getHost } from "@/lib/auth/host";

export const metadata: Metadata = { title: "Team – Quiz Night Drama" };

async function Users() {
  await connection();
  const host = await getHost();
  if (!host) redirect("/login");
  // Only the owner invites, so only the owner sees who's still waiting to accept.
  const roles = manageableRoles(host.role);
  const canManageInvitations = roles.length > 0;
  const [members, invitations, { data: organization }] = await Promise.all([
    listMembers(host),
    canManageInvitations ? listInvitations(host) : Promise.resolve([]),
    host.supabase.from("organizations").select("name").eq("id", host.orgId).maybeSingle(),
  ]);
  if (!members) return <Notice tone="danger" role="alert">The list of users couldn’t be loaded. Refresh to try again.</Notice>;
  return (
    <div className="grid max-w-260 gap-6">
      {canManageInvitations && <PendingInvitations invitations={invitations} manageable={roles} />}
      <section aria-labelledby="members-heading" className="grid gap-2">
        <h2 id="members-heading" className="font-display text-lg font-extrabold">
          Members ({members.length})
        </h2>
        <MemberList members={members} viewer={{ userId: host.userId, role: host.role }} organizationName={organization?.name ?? "this organization"} />
      </section>
    </div>
  );
}

async function InviteAction() {
  await connection();
  const host = await getHost();
  if (!host || manageableRoles(host.role).length === 0) return null;
  return <InviteForm />;
}

export default function UsersPage() {
  return (
    <>
      <PageHeader
        title="Team"
        description="Your organization’s people. The owner invites them as admins."
        actions={
          <Suspense>
            <InviteAction />
          </Suspense>
        }
      />
      <Suspense fallback={<ListSkeleton />}>
        <Users />
      </Suspense>
    </>
  );
}
