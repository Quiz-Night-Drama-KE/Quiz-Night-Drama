import { cn } from "@/lib/utils";
import { PhoneFrame, TvFrame } from "../DeviceFrame";
import { SCREENSHOTS } from "../screenshots";
import type { ReactNode } from "react";
import { DemoButton } from "./DemoButton";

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

/** The hero: the pitch, the book-a-demo button and the three screens of a night. */
export function HostHero() {
  return (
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
  );
}
