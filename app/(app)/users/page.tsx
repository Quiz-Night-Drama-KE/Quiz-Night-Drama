import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { UsersIcon } from "@/components/icons";
import { Chip } from "@/components/ui/feedback/badge";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { Notice } from "@/components/ui/feedback/notice";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";
import { InviteForm } from "@/features/users/InviteForm";
import { MemberList } from "@/features/users/MemberList";
import { PendingInvitations } from "@/features/users/PendingInvitations";
import { listInvitations, listMembers } from "@/features/users/queries";
import { ROLE_LABELS, type Role } from "@/lib/account/identity/identity";
import { manageableRoles } from "@/lib/account/members/members";
import { getHost } from "@/lib/auth/host";

export const metadata: Metadata = { title: "Team – Quiz Night Drama" };

/**
 * What each role can do, in a few words each; the chips match the ones on member rows. Everyone hosts quiz
 * nights, so there's no separate Host role: the owner, and admins.
 */
const ROLE_KEY: [Role, string][] = [
  ["owner", "Hosts nights, runs everything, and invites or removes people"],
  ["admin", "Hosts nights, plans them, and can rename the organization"],
];

function TeamHeader({ actions }: Readonly<{ actions?: React.ReactNode }>) {
  return (
    <>
      <PageHeader title="Team" description="Everyone in your organization. Only the owner invites people." actions={actions} />
      <dl aria-label="What each role can do" className="-mt-2 mb-6 grid overflow-hidden rounded-lg border border-ink-200 bg-ink-50 min-[700px]:grid-cols-2">
        {ROLE_KEY.map(([role, can]) => (
          <div key={role} className="grid content-start justify-items-start gap-1.5 border-ink-200 px-4 py-3 not-first:border-t min-[700px]:not-first:border-t-0 min-[700px]:not-first:border-l">
            <dt>
              <Chip variant="button">{ROLE_LABELS[role]}</Chip>
            </dt>
            <dd className="text-sm text-pretty text-ink-600">{can}</dd>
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
