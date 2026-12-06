import Link from "next/link";
import { PlayIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { StartNightButton } from "@/features/live/StartNightButton";
import type { Night } from "./queries";

export function DateTile({ dateIso }: Readonly<{ dateIso: string }>) {
  const date = new Date(`${dateIso}T12:00:00`);
  return (
    <div aria-hidden className="w-16 shrink-0 rounded-md border border-pink-200 bg-pink-50 py-1.5 text-center leading-tight">
      <div className="text-[0.8rem] font-bold text-magenta-700">{date.toLocaleDateString("en-GB", { weekday: "short" })}</div>
      <div className="font-display text-[1.6rem] leading-none font-extrabold text-ink-900">{date.getDate()}</div>
      <div className="text-xs text-ink-600">{date.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</div>
    </div>
  );
}

/** Drafts, the live night and nights run in the app open on Quiz nights; imports in the Library. */
export function nightHref(night: Night): string | null {
  // A live night opens its read-only page (its plan is locked until the game ends).
  if (night.status === "draft" || night.status === "live") return `/plan/${night.id}`;
  if (night.status === "played") return night.imported ? `/past-quizzes/${night.id}` : `/plan/${night.id}`;
  return null;
}

export const CHIP_TONE = { neutral: "default", warning: "warning", success: "success" } as const;

export type NightCardProps = {
  night: Night;
  /** Set on Plan: draft cards get a Go live button. "" means no game is running. */
  liveGameTitle?: string | null;
};

/** Why a draft can't go live right now, or "" when it can. */
export function goLiveBlocker(night: Night, liveGameTitle: string | null | undefined): string {
  if (liveGameTitle) return `${liveGameTitle} is live right now. Only one night can run at a time: resume or end it first.`;
  return night.readiness?.blocker ?? "Open the plan to add rounds and questions.";
}

/**
 * The live night: Resume, back to the host controls (there's nothing to start). A draft: Go live. When
 * Go live is blocked, the reason shows underneath the button, with a link to fix it.
 */
export function NightAction({ night, liveGameTitle }: Readonly<NightCardProps>) {
  if (night.status === "live") {
    return (
      <Link href="/live/game" className={buttonVariants({ size: "sm" })}>
        <PlayIcon aria-hidden />
        Resume
      </Link>
    );
  }
  return <StartNightButton nightId={night.id} blocker={goLiveBlocker(night, liveGameTitle)} showReason="text" fixHref={liveGameTitle ? "/live/game" : nightHref(night)} />;
}
