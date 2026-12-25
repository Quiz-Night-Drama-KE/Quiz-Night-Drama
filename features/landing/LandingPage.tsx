import Link from "next/link";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { Wordmark } from "@/components/brand/Wordmark";
import { WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { buttonVariants } from "@/components/ui/button";
import {
  PRODUCT_NAME,
  whatsAppDemoUrl,
  whatsAppSupportUrl,
} from "@/lib/site/contact";
import { cn } from "@/lib/utils";
import { WhatsAppButton } from "@/features/shell/WhatsAppButton";
import { HowToPlay } from "./HowToPlay";
import { JoinPinPanel } from "./JoinPinPanel";

/** The lobby row: a spread of the real avatars and team colours, as teams appear when they join. */
const LOBBY = [
  { avatar: 0, colour: 0 },
  { avatar: 1, colour: 1 },
  { avatar: 2, colour: 2 },
  { avatar: 3, colour: 3 },
  { avatar: 4, colour: 4 },
  { avatar: 5, colour: 5 },
  { avatar: 6, colour: 6 },
  { avatar: 7, colour: 7 },
  { avatar: 8, colour: 0 },
];

const footerLinkClass =
  "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

/** The public front door for this first iteration: players join a game; hosts log in or book a demo. */
export function LandingPage() {
  const year = new Date().getFullYear();
  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink-900 [--color-focus-ring:var(--pink-500)]">
      <header className="bg-indigo-50">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-4 px-5 py-4 min-[860px]:px-10">
          <Link
            href="/"
            aria-label={`${PRODUCT_NAME} home`}
            className="rounded-sm focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-pink-500"
          >
            <Wordmark size="sm" />
          </Link>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "w-auto",
            )}
          >
            <span className="max-[379px]:hidden">Host log in</span>
            <span className="min-[380px]:hidden">Log in</span>
          </Link>
        </div>
      </header>

      <main id="main" className="flex-1">
        <section className="bg-indigo-50 px-5 pt-8 pb-20 min-[860px]:px-10 min-[860px]:pt-12 min-[860px]:pb-28">
          {/* As you scroll on, the hero eases back and the How to play sheet slides up over it. */}
          <div className="landing-hero-recede">
            <JoinPinPanel />

            <div className="mx-auto mt-12 grid max-w-[56rem] justify-items-center gap-4 min-[860px]:mt-16">
              <p className="text-center font-bold text-ink-700">
                Every team gets its own avatar when it joins
              </p>
              <ul
                aria-hidden
                className="flex flex-wrap justify-center gap-2.5 min-[860px]:gap-4"
              >
                {LOBBY.map((team, index) => (
                  <li
                    key={team.avatar}
                    className="motion-safe:animate-[landing-pop_420ms_cubic-bezier(0.16,1,0.3,1)_backwards]"
                    style={{ animationDelay: `${500 + index * 90}ms` }}
                  >
                    <TeamAvatar
                      avatar={team.avatar}
                      colour={team.colour}
                      className="size-12 border-[2.5px] border-ink-900 transition-transform duration-200 hover:-translate-y-1.5 hover:rotate-[-6deg] min-[860px]:size-16"
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <HowToPlay />

        <section aria-labelledby="hosts-title" className="bg-butter-100">
          <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-6 px-5 py-12 min-[860px]:px-10 min-[860px]:py-16">
            <div className="grid max-w-[44rem] gap-2">
              <h2
                id="hosts-title"
                className="font-display text-[clamp(1.6rem,3vw,2.25rem)] leading-tight font-extrabold tracking-[-0.02em]"
              >
                Running quiz nights?
              </h2>
              <p className="text-[1.05rem] leading-relaxed text-ink-700">
                Plan rounds and questions, show the game on the venue screen,
                and let teams answer on their phones.
              </p>
            </div>
            <a
              href={whatsAppDemoUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "accent" }),
                "w-auto gap-2 px-6 text-[1.05rem]",
              )}
            >
              <WhatsAppLogo className="size-5" />
              Book a demo
              <span className="sr-only"> on WhatsApp (opens in a new tab)</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="bg-ink-900 text-ink-100">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-6 px-5 py-10 min-[860px]:px-10">
          <Wordmark size="sm" />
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
    </div>
  );
}
