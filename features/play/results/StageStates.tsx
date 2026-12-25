import { CheckIcon, MonitorIcon } from "@/components/icons";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import type { PlayerView } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { display, phasePill, stageCard } from "../playStyles";
import { MiniPodium } from "./MiniPodium";

type Team = PlayerView["team"];

function BobbingAvatar({ team, className }: Readonly<{ team: Team; className?: string }>) {
  return (
    <TeamAvatar
      avatar={team.avatar}
      colour={team.colour}
      className={cn("shrink-0 rounded-full border-(length:--outline-width) border-ink-900 motion-safe:animate-bounce motion-safe:[animation-duration:2.6s]", className)}
    />
  );
}

/** After the last round: the winners are the venue screen's moment, so the phone builds the wait. */
export function FinalWait({ team }: Readonly<{ team: Team }>) {
  return (
    <section aria-labelledby="final-wait-heading" className="grid justify-items-center gap-4 py-2 text-center">
      <p role="status" className="sr-only">
        That’s the last round. The winners are about to be announced on the big screen.
      </p>
      <h2 id="final-wait-heading" className={cn(display, "text-[2.4rem] text-ink-900")}>
        That’s a wrap!
      </h2>
      <p className={cn(phasePill, "flex items-center gap-2")}>
        <MonitorIcon aria-hidden className="size-5" /> Winners on the big screen
      </p>
      <BobbingAvatar team={team} className="size-24" />
      <MiniPodium />
      <p className="max-w-[28ch] text-ink-900">Put your phone down and enjoy the break. Open this page again any time: it catches up.</p>
    </section>
  );
}

/** A round has been marked: a small celebration, then the scores on the venue screen. */
export function RoundMarked({ roundNumber }: Readonly<{ roundNumber: number | null }>) {
  return (
    <section aria-label="Round marked" className={cn(stageCard, "grid justify-items-center gap-2 bg-mint-100 px-4 py-5 text-center")}>
      <span aria-hidden className="grid size-14 place-items-center rounded-full border-(length:--outline-width) border-ink-900 bg-mint-400 text-ink-900 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500 motion-safe:ease-(--ease-pop)">
        <CheckIcon className="size-8" />
      </span>
      <h2 aria-live="polite" className={cn(display, "text-3xl text-ink-900")}>
        {roundNumber === null ? "Round marked" : `Round ${roundNumber + 1} marked`}
      </h2>
      <p className={phasePill}>Scores coming up on the big screen</p>
    </section>
  );
}

/** The question has closed: the leaderboard is up at the venue, and the team's answer stays in view. */
export function QuestionClosed({ team, myAnswer }: Readonly<{ team: Team; myAnswer: string | null }>) {
  return (
    <section aria-label="Question closed" className={cn(stageCard, "grid justify-items-center gap-3 px-4 py-5 text-center")}>
      <BobbingAvatar team={team} className="size-16" />
      <p role="status" className={cn(display, "text-2xl text-ink-900")}>
        Leaderboard on the big screen
      </p>
      <p className="flex items-center gap-2 font-bold text-ink-900">
        <span aria-hidden className="size-2.5 rounded-full bg-magenta-700 motion-safe:animate-pulse" />
        This question is closed. The next one is coming.
      </p>
      <p className="rounded-pill bg-indigo-50 px-4 py-1.5 wrap-break-word text-indigo-800">
        {myAnswer ? (
          <>
            You said: <b>{myAnswer}</b>
          </>
        ) : (
          "No answer from your team this time."
        )}
      </p>
    </section>
  );
}
