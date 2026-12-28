import Link from "next/link";
import { DiamondMark } from "@/components/brand/DiamondMark";
import { TeamCards } from "@/components/brand/TeamCards";
import { Wordmark } from "@/components/brand/Wordmark";
import { PRODUCT_NAME } from "@/lib/site/contact";
import { SiteFooter } from "@/features/shell/SiteFooter";
import { WhatsAppButton } from "@/features/shell/WhatsAppButton";
import { HowToPlay } from "./howToPlay/HowToPlay";
import { CustomCursor } from "./story/CustomCursor";
import { HostsCurtain } from "./story/HostsCurtain";
import { LandingMotion } from "./story/LandingMotion";
import { Splash } from "./story/Splash";
import { JoinPinPanel } from "./JoinPinPanel";


export function LandingPage() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-white text-ink-900 [--color-focus-ring:var(--pink-500)]">
      <main id="main" className="flex-1 bg-indigo-100">
        <div data-hero className="relative isolate flex min-h-dvh origin-top flex-col overflow-hidden bg-white">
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
            <div className="max-[859px]:hidden">
              <TeamCards />
            </div>
          </section>
        </div>

        <HowToPlay />

        <HostsCurtain />
      </main>

      <SiteFooter contentClassName="landing-reveal" />
      <WhatsAppButton />
      <Splash />
      <CustomCursor />
      <LandingMotion />
    </div>
  );
}
