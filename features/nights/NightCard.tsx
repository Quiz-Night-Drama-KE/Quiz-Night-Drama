import { MapPinIcon, PlayIcon } from "@/components/icons";
import Link from "next/link";
import { Chip } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { StartNightButton } from "@/features/live/StartNightButton";
import { formatLongDate } from "@/lib/nights/dates";
import { cn } from "@/lib/utils";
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
function nightHref(night: Night): string | null {
  // A live night opens its read-only page (its plan is locked until the game ends).
  if (night.status === "draft" || night.status === "live") return `/plan/${night.id}`;
  if (night.status === "played") return night.imported ? `/past-quizzes/${night.id}` : `/plan/${night.id}`;
  return null;
}

const CHIP_TONE = { neutral: "default", warning: "warning", success: "success" } as const;

type NightCardProps = {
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
 * another night is live, Go live is disabled with why in a tooltip; otherwise the reason shows underneath.
 */
function NightAction({ night, liveGameTitle }: Readonly<NightCardProps>) {
  if (night.status === "live") {
    return (
      <Link href="/live/game" className={buttonVariants({ size: "sm" })}>
        <PlayIcon aria-hidden />
        Resume
      </Link>
    );
  }
  return <StartNightButton nightId={night.id} blocker={goLiveBlocker(night, liveGameTitle)} showReason={liveGameTitle ? "tooltip" : "text"} />;
}

export function NightCard({ night, liveGameTitle }: Readonly<NightCardProps>) {
  const canGoLive = night.status === "draft" && liveGameTitle !== undefined;
  const titleId = `night-${night.id}-title`;
  const href = nightHref(night);
  const label = `${night.title}, ${formatLongDate(night.night_date)}`;
  const content = (
    <>
      <div className="flex items-start gap-3.5">
        <DateTile dateIso={night.night_date} />
        {/* Mobile first: the status sits under the title, so long venue names never push the card wider than the screen. */}
        <div className="grid min-w-0 flex-1 justify-items-start gap-1.5">
          <h3 id={titleId} className="font-display text-lg leading-tight font-extrabold break-words">
            {href ? (
              // Covers the whole card, so the card opens on a click anywhere except its buttons.
              <Link href={href} aria-label={label} className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--color-focus-ring)">
                {night.title}
              </Link>
            ) : (
              night.title
            )}
          </h3>
          {night.venue && (
            <p className="flex min-w-0 items-center gap-1 text-[0.9rem] text-ink-600">
              <MapPinIcon aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{night.venue}</span>
            </p>
          )}
          {night.status === "draft" && night.readiness && <Chip variant={CHIP_TONE[night.readiness.labelTone]}>{night.readiness.label}</Chip>}
          {night.status === "live" && <Chip variant="warning">Live now</Chip>}
          {night.status === "played" && !night.imported && <Chip>Past quiz</Chip>}
        </div>
      </div>
      {night.questionCount !== undefined && (
        <div className="flex flex-wrap items-end justify-between gap-2 border-t border-ink-100 pt-3">
          <p className="flex items-baseline gap-1.5">
            <b className="font-display text-[2rem] leading-none font-extrabold text-indigo-700 tabular-nums">{night.questionCount}</b>
            <span className="text-[0.9rem] text-ink-600">question{night.questionCount === 1 ? "" : "s"}</span>
          </p>
          <span className="flex flex-wrap gap-1.5">
            {night.imported && <Chip variant="outline">Imported</Chip>}
            {night.percentCorrect !== null && night.percentCorrect !== undefined && <Chip variant="info">{night.percentCorrect}% answered right</Chip>}
          </span>
        </div>
      )}
      {(canGoLive || night.status === "live") && (
        // Above the card's link, so the button gets the click.
        <div className="relative z-10 grid justify-items-start gap-1.5 border-t border-ink-100 pt-3">
          <NightAction night={night} liveGameTitle={liveGameTitle} />
        </div>
      )}
    </>
  );
  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "relative grid min-w-0 gap-3.5 rounded-lg border border-ink-200 bg-white p-4.5",
        href && "transition-[border-color,box-shadow,translate] duration-(--duration-fast) hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-raised",
      )}
    >
      {content}
    </article>
  );
}

/** The same night as a compact row, for the List view: date, title, venue, status and Go live on Plan. */
export function NightRow({ night, liveGameTitle }: Readonly<NightCardProps>) {
  const canGoLive = night.status === "draft" && liveGameTitle !== undefined;
  const href = nightHref(night);
  const label = `${night.title}, ${formatLongDate(night.night_date)}`;
  const date = new Date(`${night.night_date}T12:00:00`);
  return (
    <div className={cn("relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3", href && "hover:bg-ink-50")}>
      <time dateTime={night.night_date} className="w-24 shrink-0 text-sm font-bold text-ink-600 tabular-nums">
        {date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
      </time>
      <div className="grid min-w-0 flex-1 basis-48 gap-0.5">
        <span className="font-bold break-words">
          {href ? (
            <Link href={href} aria-label={label} className="outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-(--color-focus-ring)">
              {night.title}
            </Link>
          ) : (
            night.title
          )}
        </span>
        {night.venue && <span className="truncate text-sm text-ink-600">{night.venue}</span>}
      </div>
      <span className="flex flex-wrap items-center gap-1.5">
        {night.status === "draft" && night.readiness && <Chip variant={CHIP_TONE[night.readiness.labelTone]}>{night.readiness.label}</Chip>}
        {night.status === "live" && <Chip variant="warning">Live now</Chip>}
        {night.status === "played" && !night.imported && <Chip>Past quiz</Chip>}
        {night.questionCount !== undefined && (
          <Chip>
            {night.questionCount} question{night.questionCount === 1 ? "" : "s"}
          </Chip>
        )}
        {night.percentCorrect !== null && night.percentCorrect !== undefined && <Chip variant="info">{night.percentCorrect}% right</Chip>}
      </span>
      {(canGoLive || night.status === "live") && (
        <div className="relative z-10 grid justify-items-start gap-1 max-[640px]:w-full">
          <NightAction night={night} liveGameTitle={liveGameTitle} />
        </div>
      )}
    </div>
  );
}
