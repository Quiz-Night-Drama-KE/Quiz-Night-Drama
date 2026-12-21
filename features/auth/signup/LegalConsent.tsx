import Link from "next/link";
import { authLinkClass } from "../form/AuthHeading";

/** The consent line under the sign-in and sign-up forms. */
export function LegalConsent() {
  return (
    <p className="text-center text-sm text-ink-600">
      By continuing, you agree to our{" "}
      <Link href="/terms" className={authLinkClass}>
        Terms of Service
      </Link>{" "}
      and acknowledge our{" "}
      <Link href="/privacy" className={authLinkClass}>
        Privacy Policy
      </Link>
      .
    </p>
  );
}
