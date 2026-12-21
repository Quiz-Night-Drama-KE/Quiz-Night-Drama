import type { Metadata } from "next";
import { AuthHeading } from "@/features/auth/form/AuthHeading";
import { ResetPasswordForm } from "@/features/auth/password/ResetPasswordForm";

export const metadata: Metadata = { title: "Set a new password – Quiz Night Drama" };

/** Reached from the reset email, through /auth/callback, which signs the person in first. */
export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading title="Set a new password" />
      <ResetPasswordForm />
    </>
  );
}
