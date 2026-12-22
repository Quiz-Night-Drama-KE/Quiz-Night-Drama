import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { UsersIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui/feedback/empty-state";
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

/** What each role can do, in one line each. */
const ROLE_KEY: [string, string][] = [
  ["Owner", "everything, including inviting and removing people"],
  ["Admin", "plans and runs quiz nights, and can rename the organization"],
  ["Host", "plans and runs quiz nights"],
];

function TeamHeader({ actions }: Readonly<{ actions?: React.ReactNode }>) {
  return (
    <>
      <PageHeader title="Team" description="Everyone in your organization. Only the owner invites people." actions={actions} />
      <dl className="-mt-2 mb-5 grid gap-x-4 gap-y-0.5 text-sm text-ink-600 min-[700px]:flex min-[700px]:flex-wrap">
        {ROLE_KEY.map(([role, can]) => (
          <div key={role}>
            <dt className="inline font-bold text-ink-900">{role}: </dt>
            <dd className="inline">{can}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

async function Team() {
  await connection();
  const host = await getHost();
  if (!host) redirect("/login");
  // Only the owner invites, so only the owner sees who's still to join.
  const roles = manageableRoles(host.role);
  const canInvite = roles.length > 0;
  const [members, invitations, { data: organization }] = await Promise.all([
    listMembers(host),
    canInvite ? listInvitations(host) : Promise.resolve([]),
    host.supabase.from("organizations").select("name").eq("id", host.orgId).maybeSingle(),
  ]);
  if (!members) {
    return (
      <>
        <TeamHeader />
        <Notice tone="danger" role="alert">Your team couldn’t be loaded. Refresh to try again.</Notice>
      </>
    );
  }
  // The owner on their own, with nobody invited yet: the empty state's Invite is the only one.
  const isAlone = canInvite && members.length === 1 && !invitations.length;
  const owner = members.find((member) => member.role === "owner");
  const ownerName = owner ? owner.displayName || owner.email : "the owner";
  return (
    <>
      <TeamHeader actions={canInvite && !isAlone ? <InviteForm /> : undefined} />
      <div className="grid gap-6">
        {isAlone ? (
          <EmptyState title="Just you so far" icon={UsersIcon} teammates={[{ avatar: 1, colour: 4 }, { avatar: 9, colour: 7 }]} action={<InviteForm />} note="Setup step 3 of 4">
            Invite the people who plan and run your quiz nights.
          </EmptyState>
        ) : (
          <section aria-labelledby="members-heading" className="grid gap-2">
            <h2 id="members-heading" className="font-display text-lg font-extrabold">
              Members <span className="font-sans text-base font-normal text-ink-600">{members.length}</span>
            </h2>
            <MemberList members={members} viewer={{ userId: host.userId, role: host.role }} organizationName={organization?.name ?? "this organization"} />
            {!canInvite && <p className="text-sm text-ink-600">To add someone, ask {ownerName}.</p>}
          </section>
        )}
        {canInvite && <PendingInvitations invitations={invitations} manageable={roles} />}
      </div>
    </>
  );
}

export default function UsersPage() {
  return (
    <Suspense
      fallback={
        <>
          <TeamHeader />
          <ListSkeleton />
        </>
      }
    >
      <Team />
    </Suspense>
  );
}
