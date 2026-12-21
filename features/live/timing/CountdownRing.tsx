"use client";

import { cn } from "@/lib/utils";
import { useCountdown } from "./useCountdown";

type CountdownRingProps = {
  /** Whole seconds left, or null for no clock. */
  remaining: number | null;
  /** The night's seconds per question: a full ring. */
  total: number;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const SIZES = {
  sm: { box: "size-14", number: "text-xl" },
  md: { box: "size-20", number: "text-3xl" },
  lg: { box: "size-[clamp(6rem,min(11vw,17.6vh),10rem)]", number: "text-[clamp(2.2rem,min(4.5vw,7.2vh),4.2rem)]" },
} as const;

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Mint while there's plenty of time, butter in the last third, red in the last 5 seconds. */
export function countdownTone(remaining: number, total: number): "plenty" | "hurry" | "last" | "up" {
  if (remaining <= 0) return "up";
  if (remaining <= 5) return "last";
  return remaining <= total / 3 ? "hurry" : "plenty";
}

const TONE_COLOUR = { plenty: "var(--mint-400)", hurry: "var(--butter-400)", last: "var(--red-700)", up: "var(--red-700)" } as const;

/**
 * The question clock: a ring that drains as time runs out, with the seconds in the middle. Each second
 * the number pops in; in the last 5 it turns red, pulses and shakes; at zero it reads "Time's up".
 * Same component on the venue screen, the host's controls and the phones.
 */
export function CountdownRing({ remaining, total, size = "md", className }: Readonly<CountdownRingProps>) {
  if (remaining === null) return null;
  const tone = countdownTone(remaining, total);
  const share = total > 0 ? Math.min(1, Math.max(0, remaining / total)) : 0;
  const sizing = SIZES[size];
  return (
    <div
      role="timer"
      aria-label={tone === "up" ? "Time's up" : `${remaining} seconds left`}
      data-tone={tone}
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full",
        sizing.box,
        tone === "last" && "motion-safe:animate-[countdown-shake_0.5s_ease-in-out_infinite]",
        className,
      )}
    >
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={9} />
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke={TONE_COLOUR[tone]}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - share)}
          className="transition-[stroke-dashoffset,stroke] duration-1000 ease-linear"
        />
      </svg>
      {tone === "last" && <span aria-hidden className="absolute inset-[12%] rounded-full bg-red-50 motion-safe:animate-ping" />}
      <span
        aria-hidden
        // A new key each second replays the pop.
        key={remaining}
        className={cn(
          "relative font-display leading-none font-extrabold tabular-nums motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:fade-in-0 motion-safe:duration-300",
          sizing.number,
          tone === "last" || tone === "up" ? "text-danger" : "text-current",
        )}
      >
        {tone === "up" ? "0" : remaining}
      </span>
    </div>
  );
}

type QuestionClockProps = Omit<CountdownRingProps, "remaining"> & {
  /** Seconds left when the server last said, or null when no question is open. */
  secondsLeft: number | null;
  /** The question on screen: a new one restarts the clock. */
  questionId: string | null;
};

/** The ring, ticking every second between server updates. */
export function QuestionClock({ secondsLeft, questionId, ...ring }: Readonly<QuestionClockProps>) {
  const remaining = useCountdown(secondsLeft, questionId);
  return <CountdownRing remaining={remaining} {...ring} />;
}
