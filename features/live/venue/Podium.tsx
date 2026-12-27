import { TrophyTileIcon } from "@/components/icons";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import type { VenuePodiumPlace } from "../venueView/venueTypes";
import type { PodiumPlace } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";

/** The podium's steps, runner-ups either side of the winner. */
const PODIUM_STEPS = [
  { place: 2, height: "h-[clamp(3.5rem,min(8vw,11vh),7rem)]", delay: "motion-safe:delay-150" },
  { place: 1, height: "h-[clamp(5rem,min(11vw,16vh),10rem)]", delay: "" },
  { place: 3, height: "h-[clamp(2.75rem,min(6vw,8.5vh),5.25rem)]", delay: "motion-safe:delay-300" },
] as const;

/**
 * The venue podium. Empty at the break, with the trophy waiting over the top step; during the reveal
 * each place's teams stand on their step once revealed, and the place being drummed shows a question mark.
 */
export function Podium({
  revealed = [],
  pending = null,
  isEntering = true,
  className,
}: Readonly<{ revealed?: VenuePodiumPlace[]; pending?: PodiumPlace["place"] | null; isEntering?: boolean; className?: string }>) {
  const isEmpty = revealed.length === 0 && pending === null;
  return (
    <div className={cn("grid w-[clamp(280px,min(56vw,80vh),760px)] grid-cols-3 items-end gap-[clamp(0.5rem,1.2vw,1rem)]", className)}>
      {PODIUM_STEPS.map((step) => {
        const place = revealed.find((entry) => entry.place === step.place);
        const isPending = pending === step.place;
        return (
          <div key={step.place} className="grid justify-items-center gap-2" data-testid={`podium-step-${step.place}`}>
            {isEmpty && step.place === 1 && (
              <TrophyTileIcon aria-hidden className="size-[clamp(2.75rem,min(5.5vw,8.8vh),4.75rem)] text-pink-500" />
            )}
            {place?.mascots?.length ? (
              <div aria-hidden className="flex justify-center -space-x-[0.6em] text-[clamp(1.75rem,min(4vw,5.5vh),4rem)] motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:fade-in-0 motion-safe:duration-500">
                {place.mascots.map((team) => (
                  <TeamAvatar key={team.name} avatar={team.avatar} colour={team.colour} className="size-[1em] rounded-full border-2 border-ink-900" />
                ))}
              </div>
            ) : null}
            {place && (
              <p className="line-clamp-2 text-center font-display text-[clamp(0.95rem,min(1.6vw,2.6vh),1.5rem)] leading-tight font-extrabold text-balance motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:fade-in-0 motion-safe:duration-500">
                {place.teams.join(" & ")}
              </p>
            )}
            {isPending && (
              <p aria-hidden className="font-display text-[clamp(1.5rem,min(3vw,4.8vh),2.6rem)] leading-none font-extrabold text-(--color-screen-fg) motion-safe:animate-pulse">
                ?
              </p>
            )}
            <div
              aria-hidden
              className={cn(
                "grid w-full place-items-center rounded-t-lg border-(length:--outline-width) border-b-0 border-(--color-outline) font-display font-extrabold text-ink-900 transition-colors duration-500",
                isEntering && "motion-safe:animate-in motion-safe:slide-in-from-bottom-6 motion-safe:fade-in-0 motion-safe:duration-700 motion-safe:fill-mode-both",
                place ? "bg-pink-500 shadow-[inset_0_calc(-1*var(--lift))_0_var(--indigo-700)]" : "bg-white shadow-[inset_0_calc(-1*var(--lift))_0_var(--pink-500)]",
                step.height,
                isEntering && step.delay,
              )}
            >
              <span className="text-[clamp(1.5rem,min(3.5vw,5.6vh),3.25rem)] leading-none">{step.place}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
