import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/ui/feedback/notice";
import { AuthHeading, authLinkClass } from "@/features/auth/form/AuthHeading";
import { LegalConsent } from "@/features/auth/signup/LegalConsent";
import { SignUpForm } from "@/features/auth/signup/SignUpForm";
import { buttonVariants } from "@/components/ui/button";
import { SIGN_UP_OPEN } from "@/lib/auth/signUp";
import { whatsAppDemoUrl } from "@/lib/site/contact";

export const metadata: Metadata = { title: "Create your organization – Quiz Night Drama" };

/** Sign-up is for quiz hosts starting their own organization; everyone else joins by invitation. */
export default function SignUpPage() {
  if (!SIGN_UP_OPEN) {
    return (
      <>
        <AuthHeading title="Accounts are by invitation">
          Quiz Night Drama is open to invited hosts for now. Already have an account?{" "}
          <Link href="/login" className={authLinkClass}>
            Log in
          </Link>
        </AuthHeading>
        <Notice tone="info" title="Joining a team?">
          Ask your organization’s owner to invite you, then use the link in their email.
        </Notice>
        <a href={whatsAppDemoUrl()} target="_blank" rel="noopener noreferrer" className={buttonVariants()}>
          Ask for a demo on WhatsApp
        </a>
      </>
    );
  }
  return (
    <>
      <AuthHeading title="Create your organization">
        For quiz hosts starting their own quiz business on Quiz Night Drama.
        Already have an account?{" "}
        <Link href="/login" className={authLinkClass}>
          Log in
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
