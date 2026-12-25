/** Kept unrouted on purpose: the hosts and venues landing page for when the app is sold. `/` is the player join page for now. */
import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { PRODUCT_NAME, whatsAppSupportUrl } from "@/lib/site/contact";
import { DemoButton } from "./DemoButton";
import { HostFeatures } from "./HostFeatures";
import { HostHero } from "./HostHero";
import { HostSteps } from "./HostSteps";

const navLinkClass =
  "inline-flex min-h-11 items-center rounded-sm px-2 font-bold text-ink-900 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-700";

/** The hosts-and-venues landing page, kept for when the app is sold to other hosts. Not routed yet: / shows the player page. */
export function HostLandingPage() {
  const year = new Date().getFullYear();
  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink-900">
      <header className="bg-indigo-50/50 text-ink-900">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 min-[860px]:px-10">
          <Link
            href="/"
            aria-label={`${PRODUCT_NAME} home`}
            className="rounded-sm focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-indigo-700"
          >
            <Wordmark size="md" />
          </Link>
          <nav
            aria-label="Main"
            className="flex items-center gap-2 min-[860px]:gap-4"
          >
            <Link href="/join" className={navLinkClass}>
              Join a game
            </Link>
            <Link href="/login" className={navLinkClass}>
              Log in
            </Link>
            <DemoButton className="hidden min-[640px]:inline-flex" />
          </nav>
        </div>
      </header>

      <main id="main">
        <HostHero />
        <HostSteps />
        <HostFeatures />

        <section aria-labelledby="demo-title" className="bg-butter-100">
          <div className="mx-auto grid max-w-[90rem] justify-items-start gap-6 px-5 py-20 min-[860px]:px-10 min-[860px]:py-28">
            <h2
              id="demo-title"
              className="max-w-[18ch] font-display text-[clamp(2rem,4.5vw,3.75rem)] leading-[1.04] font-extrabold tracking-[-0.025em] text-balance"
            >
              Want to run Quiz Night Drama at your venue?
            </h2>
            <p className="max-w-[48ch] text-[1.15rem] leading-relaxed text-ink-700">
              We&apos;re bringing hosts on one at a time. Send a message on
              WhatsApp and we&apos;ll walk you through a night.
            </p>
            <DemoButton />
          </div>
        </section>
      </main>

      <footer className="bg-ink-900 text-ink-100">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-6 px-5 py-10 min-[860px]:px-10">
          <Wordmark size="sm" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link
              href="/privacy"
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              Terms of Service
            </Link>
            <Link
              href="/cookies"
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              Cookie Policy
            </Link>
            <a
              href={whatsAppSupportUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              Help on WhatsApp
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </nav>
          <p className="w-full text-sm text-ink-300">
            © {year} {PRODUCT_NAME}
          </p>
        </div>
      </footer>
    </div>
  );
}
