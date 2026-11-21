import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountForms } from "@/features/account/AccountForms";
import { ListSkeleton, PageHeader } from "@/features/shell/PageHeader";
import { getHost } from "@/lib/auth/host";

export const metadata: Metadata = { title: "Account settings – Quiz Night Drama" };

async function Account() {
  await connection();
  const host = await getHost();
  if (!host) redirect("/login");
  const [{ data: user }, { data: organization }, { data: impact }] = await Promise.all([
    host.supabase.auth.getUser(),
    host.supabase.from("organizations").select("name").eq("id", host.orgId).maybeSingle(),
    host.supabase.rpc("organization_deletion_impact", { target_org_id: host.orgId }),
  ]);
  const deletionImpact = impact?.[0] ? { memberCount: impact[0].member_count, accountsDeleted: impact[0].accounts_deleted } : undefined;
  const displayName = typeof user.user?.user_metadata.display_name === "string" ? user.user.user_metadata.display_name : "";
  return (
    <AccountForms
      displayName={displayName}
      email={host.email ?? ""}
      organizationName={organization?.name ?? ""}
      role={host.role}
      deletionImpact={deletionImpact}
    />
  );
}

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Account settings" description="Your sign-in details and your organization." />
      <Suspense fallback={<ListSkeleton />}>
        <Account />
      </Suspense>
    </>
  );
}
