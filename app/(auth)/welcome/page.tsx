import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthHeading, authLinkClass } from "@/features/auth/form/AuthHeading";
import { LegalConsent } from "@/features/auth/signup/LegalConsent";
import { WelcomeForm } from "@/features/auth/signup/WelcomeForm";
import { listMyInvitations } from "@/features/organizations/queries";
import { ROLE_LABELS } from "@/lib/account/identity/identity";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join your team – Quiz Night Drama" };

/** Reached from an invitation email through /auth/confirm, which signs the person in first. */
async function Welcome() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login?error=callback");
  const invitations = await listMyInvitations(supabase);
  const invitationId = data.claims.user_metadata?.invitation_id;
  const invitation = invitations.find((entry) => entry.id === invitationId) ?? invitations[0];

  if (!invitation) {
    return (
      <AuthHeading title="This invitation has expired">
        Ask your organization’s owner or admin to send a new one. Already
        joined?{" "}
        <Link href="/login" className={authLinkClass}>
          Log in
        </Link>
      </AuthHeading>
    );
  }
  return (
    <>
      <AuthHeading title={`Join ${invitation.organizationName}`}>
        {invitation.invitedBy} invited you to Quiz Night Drama as {ROLE_LABELS[invitation.role].toLowerCase()}. Set up your account to get started.
      </AuthHeading>
      <WelcomeForm invitationId={invitation.id} organizationName={invitation.organizationName} />
      <LegalConsent />
    </>
  );
}

export default function WelcomePage() {
  return (
    <Suspense fallback={null}>
      <Welcome />
    </Suspense>
  );
}
