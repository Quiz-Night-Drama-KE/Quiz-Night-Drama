import Link from "next/link";

const legalLinkClass = "text-link underline decoration-link/25 underline-offset-3 hover:decoration-link";

export function LegalConsent() {
  return (
    <p className="text-center text-xs text-ink-600">
      By continuing, you agree to our{" "}
      <Link href="/terms" className={legalLinkClass}>
        Terms of Service
      </Link>{" "}
      and acknowledge our{" "}
      <Link href="/privacy" className={legalLinkClass}>
        Privacy Policy
      </Link>{" "}
      and{" "}
      <Link href="/cookies" className={legalLinkClass}>
        Cookie Policy
      </Link>
      .
    </p>
  );
}
