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

const TILE_STRIPS = ["bg-pink-200", "bg-indigo-100", "bg-butter-200", "bg-mint-200"] as const;

export function DateTile({ dateIso }: Readonly<{ dateIso: string }>) {
  const date = new Date(`${dateIso}T12:00:00`);
  return (
    <div aria-hidden className="w-[4.5rem] shrink-0 overflow-hidden rounded-lg border-2 border-ink-900 bg-white text-center leading-tight">
      <div className={cn("py-0.5 text-[0.8rem] font-bold text-ink-900", TILE_STRIPS[date.getDate() % TILE_STRIPS.length])}>
        {date.toLocaleDateString("en-GB", { weekday: "short" })}
      </div>
      <div className="pt-1 font-display text-[1.6rem] leading-none font-extrabold text-ink-900">{date.getDate()}</div>
      <div className="px-1 pb-1.5 text-[0.7rem] whitespace-nowrap text-ink-600">{date.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</div>
    </div>
  );
}

export function nightHref(night: Night): string | null {
  if (night.status === "draft" || night.status === "live") return `/nights/${night.id}`;
  if (night.status === "played") return `/nights/${night.id}`;
  return null;
}

const READINESS_CHIP = { neutral: "default", warning: "warning", success: "success" } as const;

export function ReadinessChip({ readiness }: Readonly<{ readiness: Pick<NightReadiness, "label" | "labelTone"> }>) {
  return <Chip variant={READINESS_CHIP[readiness.labelTone]}>{readiness.label}</Chip>;
}

export function NightStatusChip({ night }: Readonly<{ night: Night }>) {
  if (night.status === "live") return <Chip variant="warning">Live now</Chip>;
  if (night.status === "played") return night.imported ? <Chip variant="outline">Imported</Chip> : <Chip>Played</Chip>;
  if (night.readiness) return <ReadinessChip readiness={night.readiness} />;
  return <Chip>Draft</Chip>;
}

export function percentRightLabel(night: Night): string | null {
  return night.percentCorrect === null || night.percentCorrect === undefined ? null : `${night.percentCorrect}% right`;
}

export function nightQuestionCount(night: Night): number {
  return night.questionCount ?? night.readiness?.questionCount ?? 0;
}

export function questionCountLabel(count: number): string {
  return plural(count, "question");
}

export type NightSelection = { isSelected: (nightId: string) => boolean; toggle: (nightId: string, selected: boolean) => void };

export function isExportable(night: Night): boolean {
  return night.status === "played";
}

export function isSelectable(night: Night): boolean {
  return night.status !== "live";
}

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
  selection?: NightSelection;
  liveGameTitle?: string | null;
};

export function goLiveBlocker(night: Night, liveGameTitle: string | null | undefined): string {
  if (liveGameTitle) return `${liveGameTitle} is live right now. Only one night can run at a time: resume or end it first.`;
  return night.readiness?.blocker ?? "Open the plan to add rounds and questions.";
}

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
