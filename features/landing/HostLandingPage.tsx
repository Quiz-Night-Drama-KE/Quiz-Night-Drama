import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { buttonVariants } from "@/components/ui/button";
import {
  PRODUCT_NAME,
  whatsAppDemoUrl,
  whatsAppSupportUrl,
} from "@/lib/site/contact";
import { cn } from "@/lib/utils";
import { BrowserFrame, PhoneFrame, TvFrame } from "./DeviceFrame";
import { SCREENSHOTS, type Screenshot } from "./screenshots";

const navLinkClass =
  "inline-flex min-h-11 items-center rounded-sm px-2 font-bold text-ink-900 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-indigo-700";

/** Book a demo: opens WhatsApp in a new tab with the request already typed. */
function DemoButton({
  id,
  className,
  children = "Book a demo",
}: Readonly<{ id?: string; className?: string; children?: ReactNode }>) {
  return (
    <a
      id={id}
      href={whatsAppDemoUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ variant: "accent" }),
        "w-auto gap-2 px-6 text-[1.05rem]",
        className,
      )}
    >
      <WhatsAppLogo className="size-5" />
      {children}
      <span className="sr-only"> on WhatsApp (opens in a new tab)</span>
    </a>
  );
}

/** One of the three screens in the hero, with what it's for underneath. Settles into place once on load. */
function HeroDevice({
  label,
  delayMs,
  className,
  children,
}: Readonly<{
  label: string;
  delayMs: number;
  className?: string;
  children: ReactNode;
}>) {
  return (
    <figure
      className={cn(
        "m-0 grid content-end gap-3 motion-safe:animate-in motion-safe:slide-in-from-bottom-10 motion-safe:duration-700 motion-safe:ease-out",
        className,
      )}
      style={{ animationDelay: `${delayMs}ms`, animationFillMode: "backwards" }}
    >
      {children}
      <figcaption className="text-center text-[0.95rem] font-bold text-ink-700">
        {label}
      </figcaption>
    </figure>
  );
}

type Feature = {
  title: string;
  body: string;
  shot: Screenshot;
  frame: "phone" | "tv" | "browser";
};

const FEATURES: Feature[] = [
  {
    title: "The venue screen runs itself",
    body: "Open it on the TV or projector. It follows your phone: each question, the countdown, and the scores between rounds.",
    shot: SCREENSHOTS.leaderboard,
    frame: "tv",
  },
  {
    title: "Every team's phone is their answer pad",
    body: "Teams scan the QR code or type the PIN, pick a name and an avatar, and answer from their table. No app to download, no accounts.",
    shot: SCREENSHOTS.joinPhone,
    frame: "phone",
  },
  {
    title: "A little drama on every answer",
    body: "The fastest teams appear on the screen as they lock in, and a drumroll builds before each answer is revealed.",
    shot: SCREENSHOTS.drumroll,
    frame: "tv",
  },
  {
    title: "Help writing questions, and you decide",
    body: "Ask for questions on a topic and AI drafts them. Nothing reaches your night until you've approved or edited it.",
    shot: SCREENSHOTS.aiQuestions,
    frame: "browser",
  },
  {
    title: "Bring your old quizzes with you",
    body: "Upload past quizzes from CSV or Excel files, Quiz.com exports included. You review each question once, and it joins your library for next time.",
    shot: SCREENSHOTS.importNights,
    frame: "browser",
  },
];

const STEPS = [
  {
    title: "Plan",
    body: "Build the night from questions you've asked before, with AI help for the gaps. Repeats for your regulars are flagged.",
  },
  {
    title: "Play",
    body: "You read each question and set the pace. The venue screen shows it, and teams answer on their phones.",
  },
  {
    title: "Score",
    body: "Typed answers are marked as they come in. Teams can flag a mark, and you settle it at the break.",
  },
];

function FeatureShot({ feature }: Readonly<{ feature: Feature }>) {
  if (feature.frame === "phone") {
    return (
      <PhoneFrame
        shot={feature.shot}
        sizes="280px"
        className="mx-auto w-[min(58vw,240px)] -rotate-2"
      />
    );
  }
  if (feature.frame === "tv") {
    return (
      <TvFrame shot={feature.shot} sizes="(min-width: 900px) 50vw, 90vw" />
    );
  }
  return (
    <BrowserFrame shot={feature.shot} sizes="(min-width: 900px) 50vw, 90vw" />
  );
}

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
        <section
          aria-labelledby="hero-title"
          className="bg-indigo-50/50 text-ink-900"
        >
          <div className="mx-auto max-w-[90rem] px-5 pt-10 pb-16 min-[860px]:px-10 min-[860px]:pt-14 min-[860px]:pb-24">
            <div className="mx-auto grid max-w-[52rem] justify-items-center gap-6 text-center">
              <h1
                id="hero-title"
                className="font-display text-[clamp(2.4rem,6vw,4.75rem)] leading-[1.02] font-extrabold tracking-[-0.025em] text-balance text-indigo-700"
              >
                One night. Three screens. You run the show.
              </h1>
              <p className="max-w-[46ch] text-[clamp(1.05rem,1.6vw,1.3rem)] leading-relaxed text-ink-700 text-pretty">
                Run quiz nights from one app: plan rounds and questions, show
                the game on the venue screen, and let teams join with a PIN and
                answer on their phones.
              </p>
              <DemoButton id="hero-demo" />
            </div>

            <div className="mt-12 grid grid-cols-2 items-end gap-x-5 gap-y-8 min-[860px]:mt-16 min-[860px]:grid-cols-[1fr_3fr_1fr] min-[860px]:gap-x-8">
              <HeroDevice
                label="Your phone: you set the pace"
                delayMs={0}
                className="order-2 min-[860px]:order-1"
              >
                <PhoneFrame
                  shot={SCREENSHOTS.hostPhone}
                  sizes="(min-width: 860px) 18vw, 45vw"
                  priority
                  className="mx-auto w-full max-w-[15rem]"
                />
              </HeroDevice>
              <HeroDevice
                label="The venue screen: everyone sees the game"
                delayMs={140}
                className="order-1 col-span-2 min-[860px]:order-2 min-[860px]:col-span-1"
              >
                <TvFrame
                  shot={SCREENSHOTS.venueScreen}
                  sizes="(min-width: 860px) 55vw, 95vw"
                  priority
                />
              </HeroDevice>
              <HeroDevice
                label="Each team's phone: answers in seconds"
                delayMs={280}
                className="order-3"
              >
                <PhoneFrame
                  shot={SCREENSHOTS.teamPhone}
                  sizes="(min-width: 860px) 18vw, 45vw"
                  priority
                  className="mx-auto w-full max-w-[15rem]"
                />
              </HeroDevice>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="steps-title"
          className="mx-auto w-full max-w-[90rem] px-5 py-20 min-[860px]:px-10 min-[860px]:py-28"
        >
          <h2
            id="steps-title"
            className="max-w-[20ch] font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] font-extrabold tracking-[-0.02em] text-balance"
          >
            How a night works
          </h2>
          <ol className="mt-10 grid gap-10 min-[860px]:grid-cols-3 min-[860px]:gap-12">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="grid content-start gap-3 border-t-(length:--outline-width) border-ink-900 pt-5"
              >
                <p className="font-display text-[1.6rem] font-extrabold text-indigo-700">
                  <span aria-hidden className="me-3 text-magenta-700">
                    {index + 1}
                  </span>
                  {step.title}
                </p>
                <p className="max-w-[40ch] text-[1.05rem] leading-relaxed text-ink-700">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="features-title"
          className="bg-ink-50 py-20 min-[860px]:py-28"
        >
          <h2 id="features-title" className="sr-only">
            What you get
          </h2>
          <div className="mx-auto grid max-w-[90rem] gap-20 px-5 min-[860px]:gap-28 min-[860px]:px-10">
            {FEATURES.map((feature, index) => (
              <article
                key={feature.title}
                className="grid items-center gap-8 min-[900px]:grid-cols-2 min-[900px]:gap-16"
              >
                <div
                  className={cn(
                    "grid gap-4",
                    index % 2 === 1 && "min-[900px]:order-2",
                  )}
                >
                  <h3 className="max-w-[18ch] font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance">
                    {feature.title}
                  </h3>
                  <p className="max-w-[44ch] text-[1.1rem] leading-relaxed text-ink-700">
                    {feature.body}
                  </p>
                </div>
                <div className={cn(feature.frame === "phone" && "py-4")}>
                  <FeatureShot feature={feature} />
                </div>
              </article>
            ))}
          </div>
        </section>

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
