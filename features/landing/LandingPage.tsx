import Link from "next/link";
import { DiamondMark } from "@/components/brand/DiamondMark";
import { TeamCards } from "@/components/brand/TeamCards";
import { Wordmark } from "@/components/brand/Wordmark";
import {
  PRODUCT_NAME,
  whatsAppSupportUrl,
} from "@/lib/site/contact";
import { WhatsAppButton } from "@/features/shell/WhatsAppButton";
import { HowToPlay } from "./HowToPlay";
import { CustomCursor } from "./story/CustomCursor";
import { HostsCurtain } from "./story/HostsCurtain";
import { LandingMotion } from "./story/LandingMotion";
import { Splash } from "./story/Splash";
import { JoinPinPanel } from "./JoinPinPanel";


const footerLinkClass =
  "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

/** The public front door for this first iteration: players join a game; hosts log in or book a demo. */
export function LandingPage() {
  const year = new Date().getFullYear();
  return (
    <div className="relative flex min-h-dvh flex-col bg-white text-ink-900 [--color-focus-ring:var(--pink-500)]">
      {/* Behind the hero is How to play's first stage colour, so leaving the hero (it shrinks into a card) flows into the story. */}
      <main id="main" className="flex-1 bg-indigo-100">
        {/* Warm paper; the logo is a quiet ink signature, the headline and the teams carry the page.
            One task first (join), one way in for hosts (top right), one line on what this is. */}
        <div data-hero className="relative isolate flex min-h-dvh origin-top flex-col overflow-hidden bg-white">
          {/* The symbol, faded into the paper's bottom-right corner; it turns a little as you scroll. */}
          <DiamondMark tone="current" className="landing-diamond pointer-events-none absolute -z-10 h-[min(70vh,42rem,100vw)] w-auto text-ink-900 opacity-[0.07]" />

          <header className="flex items-center justify-between gap-3 px-5 py-5 min-[860px]:px-12 min-[860px]:py-7">
            <Link
              href="/"
              aria-label={`${PRODUCT_NAME} home`}
              className="rounded-sm focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-pink-500"
            >
              <Wordmark size="sm" tone="ink" className="max-[419px]:text-[1.05rem]" />
            </Link>
            <Link
              href="/login"
             
              className="inline-flex min-h-11 shrink-0 items-center rounded-pill border border-ink-900 px-5 font-display font-bold max-[419px]:px-4 transition-colors hover:bg-ink-900 hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-pink-500"
            >
              {/* Narrow phones: the short label, so the logo and the button share one row. */}
              <span className="max-[419px]:sr-only">Host log in</span>
              <span aria-hidden className="min-[420px]:hidden">Log in</span>
            </Link>
          </header>

          <section
            aria-labelledby="join-title"
            className="grid flex-1 grid-cols-[minmax(0,1fr)] content-center gap-12 px-5 pb-16 min-[860px]:grid-cols-[1.1fr_1fr] min-[860px]:items-center min-[860px]:px-12"
          >
            <div className="grid grid-cols-[minmax(0,1fr)] gap-7 motion-safe:animate-[landing-rise_900ms_cubic-bezier(0.16,1,0.3,1)_both]">
              <JoinPinPanel />
              <p className="max-w-[30rem] text-[1.05rem] leading-relaxed text-ink-700">
                Live quiz nights for venues. The questions play on the big screen; each team answers on one phone.
              </p>
            </div>
            {/* Phones keep the join form alone on screen. */}
            <div className="max-[859px]:hidden">
              <TeamCards />
            </div>
          </section>
        </div>

        <HowToPlay />

        <HostsCurtain />
      </main>

      <footer className="bg-ink-900 text-ink-100">
        <div className="landing-reveal mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-6 px-5 py-10 min-[860px]:px-10">
          <Wordmark size="sm" tone="white" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1">
            <Link href="/privacy" className={footerLinkClass}>
              Privacy Policy
            </Link>
            <Link href="/terms" className={footerLinkClass}>
              Terms of Service
            </Link>
            <Link href="/cookies" className={footerLinkClass}>
              Cookie Policy
            </Link>
            <a
              href={whatsAppSupportUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={footerLinkClass}
            >
              Help on WhatsApp
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </nav>
          <p className="w-full text-sm text-ink-400">
            © {year} {PRODUCT_NAME}
          </p>
        </div>
      </footer>
      <WhatsAppButton />
      <Splash />
      <CustomCursor />
      <LandingMotion />
    </div>
  );
}
