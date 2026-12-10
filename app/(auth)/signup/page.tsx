import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/ui/notice";
import { AuthHeading, authLinkClass } from "@/features/auth/AuthHeading";
import { LegalConsent } from "@/features/auth/LegalConsent";
import { SignUpForm } from "@/features/auth/SignUpForm";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata("Create your organization – Quiz Night Drama", "/signup");

/** Sign-up is for quiz hosts starting their own organization; everyone else joins by invitation. */
export default function SignUpPage() {
  return (
    <>
      <AuthHeading title="Create your organization">
        For quiz hosts starting their own quiz business on Quiz Night Drama.
        Already have an account?{" "}
        <Link href="/login" className={authLinkClass}>
          Login
        </Link>
      </AuthHeading>
      <Notice tone="info" title="Joining an existing team?">
        Don’t create a new organization. Ask your organization’s owner or admin
        to invite you, then use the link in their email.
      </Notice>
      <SignUpForm />
      <LegalConsent />
    </>
  );
}
