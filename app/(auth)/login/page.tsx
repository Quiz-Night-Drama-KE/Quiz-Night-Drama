import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthHeading, authLinkClass } from "@/features/auth/form/AuthHeading";
import { LegalConsent } from "@/features/auth/signup/LegalConsent";
import { GoogleButton, OrDivider } from "@/features/auth/signin/GoogleButton";
import { SignInForm } from "@/features/auth/signin/SignInForm";
import { UrlNotice } from "@/features/auth/form/UrlNotice";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata("Login – Quiz Night Drama", "/login");

/** Fully static: the only URL-dependent part (the ?error= notice) reads the URL in the browser. */
export default function LoginPage() {
  return (
    <>
      <AuthHeading title="Log in to Quiz Night Drama">
        Starting a quiz business?{" "}
        <Link href="/signup" className={authLinkClass}>
          Create an organization
        </Link>
      </AuthHeading>
      <Suspense fallback={null}>
        <UrlNotice />
      </Suspense>
      <GoogleButton />
      <OrDivider />
      <SignInForm />
      <LegalConsent />
    </>
  );
}
