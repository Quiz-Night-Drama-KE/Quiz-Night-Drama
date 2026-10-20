import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthHeading, authLinkClass } from "@/features/auth/AuthHeading";
import { LegalConsent } from "@/features/auth/LegalConsent";
import { GoogleButton, OrDivider } from "@/features/auth/GoogleButton";
import { SignInForm } from "@/features/auth/SignInForm";
import { UrlNotice } from "@/features/auth/UrlNotice";

export const metadata: Metadata = { title: "Sign in · Quiz Night Drama" };

/** Fully static: the only URL-dependent part (the ?error= notice) reads the URL in the browser. */
export default function LoginPage() {
  return (
    <>
      <AuthHeading title="Sign in">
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
