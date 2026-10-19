import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading, authLinkClass } from "@/features/auth/AuthHeading";
import { LegalConsent } from "@/features/auth/LegalConsent";
import { GoogleButton, OrDivider } from "@/features/auth/GoogleButton";
import { SignUpForm } from "@/features/auth/SignUpForm";

export const metadata: Metadata = { title: "Create your account · Trivia Night" };

export default function SignUpPage() {
  return (
    <>
      <AuthHeading title="Create your account">
        Already have one?{" "}
        <Link href="/login" className={authLinkClass}>
          Sign in
        </Link>
      </AuthHeading>
      <GoogleButton />
      <OrDivider />
      <SignUpForm />
      <LegalConsent />
    </>
  );
}
