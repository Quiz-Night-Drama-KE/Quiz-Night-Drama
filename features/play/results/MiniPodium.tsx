import { TrophyTileIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/** Runner-ups either side of the winner, as on the venue screen. */
const STEPS = [
  { place: 2, height: "h-14", delay: "motion-safe:delay-150" },
  { place: 1, height: "h-20", delay: "" },
  { place: 3, height: "h-10", delay: "motion-safe:delay-300" },
];

/** A small empty podium, echoing the venue screen's break: the reveal still to come. */
export function MiniPodium() {
  return (
    <div aria-hidden className="grid w-56 grid-cols-3 items-end gap-2">
      {STEPS.map((step) => (
        <div key={step.place} className="grid justify-items-center gap-1.5">
          {step.place === 1 && <TrophyTileIcon className="size-10 text-pink-500 motion-safe:animate-bounce motion-safe:[animation-duration:2.4s]" />}
          <div
            className={cn(
              "grid w-full place-items-center rounded-t-md border-(length:--outline-width) border-b-0 border-ink-900 bg-white font-display text-2xl leading-none font-extrabold text-indigo-700 shadow-[inset_0_calc(-1*var(--lift))_0_var(--pink-500)] motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in-0 motion-safe:duration-700 motion-safe:fill-mode-both",
              step.height,
              step.delay,
            )}
          >
            {step.place}
          </div>
        </div>
      ))}
    </div>
  );
}
