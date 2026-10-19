import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Notice } from "@/components/ui/notice";
import { ListSkeleton, PageHeader } from "@/features/shell/PageHeader";
import { MemberList } from "@/features/users/MemberList";
import { listMembers } from "@/features/users/queries";
import { getHost } from "@/lib/auth/host";

export const metadata: Metadata = { title: "Users · Trivia Night" };

async function Users() {
  await connection();
  const host = await getHost();
  if (!host) redirect("/login");
  const [members, { data: organization }] = await Promise.all([
    listMembers(host),
    host.supabase.from("organizations").select("name").eq("id", host.orgId).maybeSingle(),
  ]);
  if (!members) return <Notice tone="danger" role="alert">The list of users couldn’t be loaded. Refresh to try again.</Notice>;
  return <MemberList members={members} viewer={{ userId: host.userId, role: host.role }} organizationName={organization?.name ?? "this organization"} />;
}

export default function UsersPage() {
  return (
    <>
      <PageHeader title="Users" description="Everyone in your organization. Owners and admins can remove people." />
      <Suspense fallback={<ListSkeleton />}>
        <Users />
      </Suspense>
    </>
  );
}
