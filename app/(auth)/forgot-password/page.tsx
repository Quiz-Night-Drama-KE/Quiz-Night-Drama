import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading, authLinkClass } from "@/features/auth/form/AuthHeading";
import { ForgotPasswordForm } from "@/features/auth/password/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset your password – Quiz Night Drama" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading title="Reset your password">
        Enter the email you log in with and we’ll send you a link to set a new password.
      </AuthHeading>
      <ForgotPasswordForm />
      <p>
        <Link href="/login" className={`${authLinkClass} inline-flex min-h-11 items-center`}>
          Back to login
        </Link>
      </p>
    </>
  );
}
