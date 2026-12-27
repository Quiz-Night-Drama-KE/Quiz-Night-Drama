import { type CSSProperties, Fragment } from "react";
import { TrophyTileIcon } from "@/components/icons";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import type { VenuePodiumPlace } from "../venueView/venueTypes";
import type { PodiumPlace } from "@/lib/live/scoring";
import { cn } from "@/lib/utils";
import { Confetti } from "@/components/brand/Confetti";
import { Drum } from "./Drum";
import styles from "./finale.module.css";
import { big } from "./venueStyles";
import { pluralSuffix } from "@/lib/format/plural";

/** How long each place's drum roll lasts. Only the winner gets one: the runners-up are revealed straight away, so the roll stays special. */
export const DRUM_ROLL_MS: Record<PodiumPlace["place"], number> = { 3: 0, 2: 0, 1: 6000 };

/** The sticks' beat per place: the closer to the winner, the faster the roll. */
const BEAT_MS: Record<PodiumPlace["place"], number> = { 3: 190, 2: 140, 1: 95 };

/** The line the drum roll builds, word by word, over its length. */
const BUILD_UP: Record<PodiumPlace["place"], string> = {
  3: "In third place…",
  2: "In second place…",
  1: "And the winner is…",
};

/** The drum roll: a drawn drum in a pulsing spotlight while the place's line builds up word by word. */
function DrumRoll({ place }: Readonly<{ place: PodiumPlace["place"] }>) {
  const words = BUILD_UP[place].split(" ");
  const wordGap = (DRUM_ROLL_MS[place] * 0.7) / words.length;
  return (
    <div role="status" className="grid justify-items-center gap-[clamp(0.75rem,2vh,1.5rem)] text-center">
      <p className="sr-only">Drum roll…</p>
      <div className="relative grid place-items-center">
        <div
          aria-hidden
          className={cn(styles.spotlight, "absolute inset-[-30%] rounded-full bg-[radial-gradient(closest-side,var(--pink-500),transparent)]")}
          style={{ "--beat": `${BEAT_MS[place]}ms` } as CSSProperties}
        />
        <Drum beatMs={BEAT_MS[place]} className={cn("relative", place === 1 ? "w-[clamp(9rem,min(22vw,30vh),17rem)]" : "w-[clamp(8rem,min(18vw,25vh),14rem)]")} />
      </div>
      <p aria-hidden className={cn(big, place === 1 ? "text-[clamp(2.2rem,min(5.5vw,8.8vh),5rem)]" : "text-[clamp(1.8rem,min(4.2vw,6.7vh),3.8rem)]")}>
        {/* The space sits between the words: inside an animated inline-block it collapses ("Andthewinner"). */}
        {words.map((word, index) => (
          <Fragment key={word}>
            {index > 0 && " "}
            <span className={styles.word} style={{ animationDelay: `${Math.round(index * wordGap)}ms` }}>
              {word}
            </span>
          </Fragment>
        ))}
      </p>
    </div>
  );
}

/** The revealed place: its teams and their mascots zoom in; the winner gets the trophy and a burst of confetti. */
function Revealed({ place }: Readonly<{ place: VenuePodiumPlace }>) {
  const isWinner = place.place === 1;
  return (
    <div className="grid justify-items-center gap-[clamp(0.5rem,1.5vh,1rem)] text-center motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:fade-in motion-safe:duration-700 motion-safe:ease-out">
      {isWinner && <Confetti />}
      {place.mascots?.length ? (
        <div aria-hidden className="flex items-end justify-center gap-[clamp(0.5rem,1.5vw,1.25rem)]">
          {place.mascots.map((team) => (
            <TeamAvatar
              key={team.name}
              avatar={team.avatar}
              colour={team.colour}
              className={cn(
                "rounded-full border-(length:--outline-width) border-ink-900 shadow-[0_6px_0_var(--ink-900)]",
                isWinner ? "size-[clamp(3.5rem,min(10vw,13vh),10rem)]" : "size-[clamp(3rem,min(8vw,11vh),8rem)]",
              )}
            />
          ))}
        </div>
      ) : (
        isWinner && <TrophyTileIcon aria-hidden className="size-[clamp(3rem,min(7vw,11vh),6rem)] text-pink-500" />
      )}
      <p className="rounded-pill bg-pink-500 px-5 py-1 font-display text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] font-extrabold text-ink-900">{place.label}</p>
      <h1 className={cn(big, isWinner ? "text-[clamp(2.6rem,min(7vw,11vh),6.5rem)]" : "text-[clamp(2.2rem,min(5.5vw,8.8vh),5rem)]")}>{place.teams.join(" & ")}</h1>
      <p className="text-[clamp(1.1rem,min(2vw,3.2vh),1.8rem)] text-(--color-screen-muted) tabular-nums">
        {place.score} point{pluralSuffix(place.score)}
        {place.teams.length > 1 && ", tied"}
        {place.isAheadOnTime && ", won on time"}
      </p>
    </div>
  );
}

/** One podium place on the venue screen: its drum roll, then the reveal. */
export function PlaceReveal({ place, isRevealed }: Readonly<{ place: VenuePodiumPlace; isRevealed: boolean }>) {
  return isRevealed ? <Revealed place={place} /> : <DrumRoll place={place.place} />;
}
