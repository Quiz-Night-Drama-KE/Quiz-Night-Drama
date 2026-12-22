import type { Metadata } from "next";
import { Suspense } from "react";
import { WHATSAPP_GREEN, WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { AuthHeading, authLinkClass } from "@/features/auth/form/AuthHeading";
import { LegalConsent } from "@/features/auth/signup/LegalConsent";
import { GoogleButton, OrDivider } from "@/features/auth/signin/GoogleButton";
import { SignInForm } from "@/features/auth/signin/SignInForm";
import { UrlNotice } from "@/features/auth/form/UrlNotice";
import { whatsAppDemoUrl } from "@/lib/site/contact";
import { publicPageMetadata } from "@/lib/site/seo";

export const metadata: Metadata = publicPageMetadata(
  "Log in – Quiz Night Drama",
  "/login",
);

/** Fully static: the only URL-dependent part (the ?error= notice) reads the URL in the browser. */
export default function LoginPage() {
  return (
    <>
      <AuthHeading
        eyebrow="Hosts, places please"
        title={
          <>
            Ready for tonight’s{" "}
            <span className="relative whitespace-nowrap">
              round?
              <svg
                aria-hidden
                viewBox="0 0 120 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1.5 left-0 h-2.5 w-full text-pink-500"
              >
                <path d="M2 8 C 30 2, 60 12, 118 4" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </>
        }
      >
        New here?{" "}
        <a
          href={whatsAppDemoUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className={authLinkClass}
        >
          <span style={{ color: WHATSAPP_GREEN }}>
            <WhatsAppLogo className="mr-1 inline size-3.5 align-[-0.15em]" />
          </span>
          Ask for a demo on WhatsApp
          <span className="sr-only">(opens in a new tab)</span>
        </a>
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
