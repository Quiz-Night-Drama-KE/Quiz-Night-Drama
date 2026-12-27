import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountForms, type AccountTab } from "@/features/account/AccountForms/AccountForms";
import { ListSkeleton } from "@/components/ui/feedback/list-skeleton";
import { PageHeader } from "@/features/shell/PageHeader";
import { getHost } from "@/lib/auth/host";
import { hasPassword, usesGoogle } from "@/lib/account/signInMethod/signInMethod";

export const metadata: Metadata = { title: "Account settings – Quiz Night Drama" };

type EmailChangeStep = "half" | "done";
const TABS: AccountTab[] = ["profile", "sign-in", "danger"];

async function Account({ emailChangeStep, initialTab }: Readonly<{ emailChangeStep?: EmailChangeStep; initialTab?: AccountTab }>) {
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
      email={user.user?.email ?? host.email ?? ""}
      pendingEmail={user.user?.new_email}
      emailChangeStep={emailChangeStep}
      organizationName={organization?.name ?? ""}
      role={host.role}
      deletionImpact={deletionImpact}
      userId={host.userId}
      hasPassword={hasPassword(user.user)}
      usesGoogle={usesGoogle(user.user)}
      initialTab={initialTab}
    />
  );
}

export default async function AccountPage({ searchParams }: Readonly<{ searchParams: Promise<{ [key: string]: string | string[] | undefined }> }>) {
  const params = await searchParams;
  const step = params.email_change;
  const emailChangeStep = step === "half" || step === "done" ? step : undefined;
  const initialTab = TABS.find((tab) => tab === params.tab);
  return (
    <>
      <PageHeader title="Account settings" description="Your sign-in details and your organization." />
      <Suspense fallback={<ListSkeleton />}>
        <Account emailChangeStep={emailChangeStep} initialTab={initialTab} />
      </Suspense>
    </>
  );
}
