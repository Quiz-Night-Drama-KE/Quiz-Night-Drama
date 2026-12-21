import { MapPinIcon } from "@/components/icons";
import Link from "next/link";
import { Chip } from "@/components/ui/feedback/badge";
import { formatLongDate } from "@/lib/nights/dates";
import { cn } from "@/lib/utils";
import { NightMenu } from "./NightMenu";
import { DateTile, isSelectable, NightAction, nightQuestionCount, NightStatusChip, type NightCardProps, nightHref, SelectNightBox } from "./nightCardParts";

export { DateTile, goLiveBlocker } from "./nightCardParts";

export function NightCard({ night, liveGameTitle, selection }: Readonly<NightCardProps>) {
  const canGoLive = night.status === "draft" && liveGameTitle !== undefined;
  const titleId = `night-${night.id}-title`;
  const href = nightHref(night);
  const label = `${night.title}, ${formatLongDate(night.night_date)}`;
  const hasAction = canGoLive || night.status === "live";
  const count = nightQuestionCount(night);
  const content = (
    <>
      <div className="flex items-start gap-3.5">
        <DateTile dateIso={night.night_date} />
        {/* Same slots on every card: title, venue (or "No venue"), one status chip. */}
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
          <p className="flex min-w-0 max-w-full items-center gap-1 text-[0.9rem] text-ink-600">
            <MapPinIcon aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{night.venue || "No venue"}</span>
          </p>
          <NightStatusChip night={night} />
        </div>
        {selection && isSelectable(night) && (
          <div className="relative z-10 flex items-center gap-1">
            <SelectNightBox night={night} selection={selection} />
            <NightMenu night={night} />
          </div>
        )}
      </div>
      {/* Pinned to the bottom, so cards in a row end level: the question count, then Go live on drafts or % right on past nights. */}
      <div className="relative z-10 mt-auto flex min-h-14 flex-wrap items-center justify-between gap-2 border-t border-ink-100 pt-3">
        <p className="flex items-baseline gap-1.5">
          <b className="font-display text-[2rem] leading-none font-extrabold text-indigo-700 tabular-nums">{count}</b>
          <span className="text-[0.9rem] text-ink-600">question{count === 1 ? "" : "s"}</span>
        </p>
        {hasAction ? (
          <NightAction night={night} liveGameTitle={liveGameTitle} />
        ) : (
          night.percentCorrect !== null && night.percentCorrect !== undefined && <Chip variant="info">{night.percentCorrect}% answered right</Chip>
        )}
      </div>
    </>
  );
  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "relative flex h-full min-w-0 flex-col gap-3.5 rounded-lg border border-ink-200 bg-white p-4.5",
        href && "transition-[border-color,box-shadow,translate] duration-(--duration-fast) hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-raised",
      )}
    >
      {content}
    </article>
  );
}
