import { WhatsAppLogo } from "@/components/brand/WhatsAppLogo";
import { buttonVariants } from "@/components/ui/button";
import { whatsAppDemoUrl } from "@/lib/site/contact";
import { cn } from "@/lib/utils";
import { RevealWords } from "./RevealWords";
import { VenueCard } from "./VenueCard";

/** The curtain call, for hosts: the lights come up (a circle of light magenta opens over the stage) and the pitch arrives word by word beside a sample of the venue screen. */
export function HostsCurtain() {
  return (
    <section aria-labelledby="hosts-title" data-curtain className="relative bg-magenta-100 text-ink-900">
      <div className="mx-auto grid min-h-[80dvh] max-w-[80rem] grid-cols-[minmax(0,1fr)] content-center items-center gap-14 px-5 py-20 min-[860px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] min-[860px]:px-10">
        <div className="grid gap-8">
          <h2 id="hosts-title" className="max-w-[10ch] font-display text-[clamp(2.6rem,7vw,5.6rem)] leading-[0.92] font-extrabold tracking-[-0.04em]">
            <RevealWords text="Running quiz nights?" />
          </h2>
          <p className="max-w-[40ch] text-[clamp(1.1rem,2vw,1.35rem)] leading-relaxed text-ink-700">
            <RevealWords delay={0.35} text="Plan rounds and questions, show the game on the venue screen, and let teams answer on their phones." />
          </p>
          <a
            href={whatsAppDemoUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "accent" }), "landing-reveal-pop w-auto justify-self-start gap-2 px-7 text-[1.1rem]")}
          >
            <WhatsAppLogo className="size-5" />
            Book a demo
            <span className="sr-only"> on WhatsApp (opens in a new tab)</span>
          </a>
        </div>
        <div className="flex justify-center min-[860px]:justify-end">
          <VenueCard />
        </div>
      </div>
    </section>
  );
}
