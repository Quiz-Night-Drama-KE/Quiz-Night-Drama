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
import { PhoneFrame } from "./DeviceFrame";
import { JoinPinPanel } from "./JoinPinPanel";
import type { Screenshot } from "./screenshots";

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

/** Real phone screens from a test game (sample teams), 390×844 at 2x. */
const phoneShot = (src: string, alt: string): Screenshot => ({
  src,
  alt,
  width: 780,
  height: 1688,
});

const STEPS = [
  {
    title: "Enter the PIN",
    body: "It's on the venue screen. Or scan the QR code next to it.",
    shot: phoneShot(
      "/landing/how-to-play-pin.webp",
      "A phone on the join page: the game PIN filled in and a team name typed.",
    ),
  },
  {
    title: "Name your team",
    body: "Type your team name and you get your own avatar and colour. One phone per team is all you need.",
    shot: phoneShot(
      "/landing/how-to-play-team.webp",
      "A team's phone after joining: its avatar, its name and a note that it's waiting for the host.",
    ),
  },
  {
    title: "Answer on your phone",
    body: "The host reads each question. Type or tap your answer before time runs out.",
    shot: phoneShot(
      "/landing/how-to-play-answer.webp",
      "A team's phone during a question: the question, a countdown and the answer typed in.",
    ),
  },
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

        <section
          aria-labelledby="how-title"
          className="relative z-10 -mt-10 rounded-t-[2.5rem] bg-white shadow-[0_-12px_32px_rgb(28_26_43/0.08)] min-[860px]:-mt-14 min-[860px]:rounded-t-[3.5rem]"
        >
          <div className="mx-auto w-full max-w-[90rem] px-5 py-16 min-[860px]:px-10 min-[860px]:py-24">
            <h2
              id="how-title"
              className="font-display text-[clamp(1.9rem,4vw,3rem)] leading-[1.05] font-extrabold tracking-[-0.02em]"
            >
              How to play
            </h2>
            <ol className="mt-8 grid gap-6 min-[860px]:mt-12 min-[860px]:grid-cols-3 min-[860px]:gap-10">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="landing-reveal grid content-start justify-items-center gap-3 text-center"
                >
                  <PhoneFrame
                    shot={step.shot}
                    sizes="(min-width: 860px) 15rem, 14rem"
                    className="mb-4 w-[min(14rem,70vw)] justify-self-center min-[860px]:w-60"
                  />
                  <p className="flex items-center justify-center gap-3 font-display text-[1.5rem] font-extrabold">
                    <span
                      aria-hidden
                      className="grid size-10 shrink-0 place-items-center rounded-full border-[2.5px] border-ink-900 bg-butter-400 text-[1.2rem]"
                    >
                      {index + 1}
                    </span>
                    {step.title}
                  </p>
                  <p className="max-w-[38ch] text-[1.05rem] leading-relaxed text-ink-700">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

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
