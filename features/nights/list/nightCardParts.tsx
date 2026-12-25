import Link from "next/link";
import { PlayIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { Chip } from "@/components/ui/feedback/badge";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { cn } from "@/lib/utils";
import { StartNightButton } from "@/features/live/host/StartNightButton";
import type { NightReadiness } from "@/lib/nights/readiness";
import type { Night } from "../queries";
import { plural } from "@/lib/format/plural";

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

/** Every night opens under Nights: drafts, the live one (read-only), and played nights, run in the app or imported. */
export function nightHref(night: Night): string | null {
  // A live night opens its read-only page (its plan is locked until the game ends).
  if (night.status === "draft" || night.status === "live") return `/nights/${night.id}`;
  if (night.status === "played") return `/nights/${night.id}`;
  return null;
}

const READINESS_CHIP = { neutral: "default", warning: "warning", success: "success" } as const;

/**
 * The one status chip every night shows, in the same place: "Live now", "Played" or "Imported", and for a
 * night coming up, whether it can go live ("Ready to go live", "3 of 20 questions", "No rounds yet").
 */
/** Whether a night coming up can go live: "Ready to go live", "3 to review", "3 of 20 questions". */
export function ReadinessChip({ readiness }: Readonly<{ readiness: Pick<NightReadiness, "label" | "labelTone"> }>) {
  return <Chip variant={READINESS_CHIP[readiness.labelTone]}>{readiness.label}</Chip>;
}

export function NightStatusChip({ night }: Readonly<{ night: Night }>) {
  if (night.status === "live") return <Chip variant="warning">Live now</Chip>;
  if (night.status === "played") return night.imported ? <Chip variant="outline">Imported</Chip> : <Chip>Played</Chip>;
  if (night.readiness) return <ReadinessChip readiness={night.readiness} />;
  return <Chip>Draft</Chip>;
}

/** "62% right", in the same quiet words as a question's play record. */
export function percentRightLabel(night: Night): string | null {
  return night.percentCorrect === null || night.percentCorrect === undefined ? null : `${night.percentCorrect}% right`;
}

/** How many questions a night has: asked on a past night, planned on a draft (0 when it has none yet). */
export function nightQuestionCount(night: Night): number {
  return night.questionCount ?? night.readiness?.questionCount ?? 0;
}

export function questionCountLabel(count: number): string {
  return plural(count, "question");
}

/** Which nights are ticked (to export or delete), and how to tick one. */
export type NightSelection = { isSelected: (nightId: string) => boolean; toggle: (nightId: string, selected: boolean) => void };

/** Past nights (played in the app or imported) have results to export; upcoming and live ones don't yet. */
export function isExportable(night: Night): boolean {
  return night.status === "played";
}

/** Any night but the live one can be ticked: to delete, and past ones to export too. */
export function isSelectable(night: Night): boolean {
  return night.status !== "live";
}

/** The tick box that picks a night. Sits above the card's or row's covering link. */
export function SelectNightBox({ night, selection, className }: Readonly<{ night: Night; selection: NightSelection; className?: string }>) {
  return (
    <Checkbox
      aria-label={`Select ${night.title}`}
      checked={selection.isSelected(night.id)}
      onCheckedChange={(checked) => selection.toggle(night.id, checked)}
      className={cn("z-10", className)}
    />
  );
}

export type NightCardProps = {
  night: Night;
  /** On the Nights list: every night but the live one gets a tick box and a ⋮ menu. */
  selection?: NightSelection;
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
 * Go live is blocked, the reason is in a tooltip and the button's accessible description.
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
  return <StartNightButton nightId={night.id} blocker={goLiveBlocker(night, liveGameTitle)} showReason="tooltip" />;
}
