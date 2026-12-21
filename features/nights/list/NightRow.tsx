import Link from "next/link";
import { Chip } from "@/components/ui/feedback/badge";
import { formatLongDate } from "@/lib/nights/dates";
import { cn } from "@/lib/utils";
import { NightMenu } from "./NightMenu";
import { isSelectable, NightAction, nightQuestionCount, NightStatusChip, questionCountLabel, type NightCardProps, nightHref, SelectNightBox } from "./nightCardParts";

/** The same night as a compact row, for the List view: date, title, venue, status and Go live on Plan. */
export function NightRow({ night, liveGameTitle, selection }: Readonly<NightCardProps>) {
  const canGoLive = night.status === "draft" && liveGameTitle !== undefined;
  const href = nightHref(night);
  const label = `${night.title}, ${formatLongDate(night.night_date)}`;
  const date = new Date(`${night.night_date}T12:00:00`);
  return (
    <div className={cn("relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3", href && "hover:bg-ink-50")}>
      {/* Every row keeps the tick box's slot, so dates line up; the live night has none. */}
      {selection && <span className="flex w-5 shrink-0">{isSelectable(night) && <SelectNightBox night={night} selection={selection} />}</span>}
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
        <span className="truncate text-sm text-ink-600">{night.venue || "No venue"}</span>
      </div>
      {/* Status chip first, in a fixed-width slot, then the counts: the same columns on every row. */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="flex w-36 shrink-0 items-center">
          <NightStatusChip night={night} />
        </span>
        <span className="flex w-52 shrink-0 items-center gap-1.5 whitespace-nowrap">
          <Chip>{questionCountLabel(nightQuestionCount(night))}</Chip>
          {night.percentCorrect !== null && night.percentCorrect !== undefined && <Chip variant="info">{night.percentCorrect}% right</Chip>}
        </span>
      </div>
      {/* Every row keeps the action's slot, so the chips line up whether or not a row has Go live. */}
      {(liveGameTitle !== undefined || night.status === "live") && (
        <div className={cn("relative z-10 flex w-28 shrink-0 justify-end max-[640px]:w-full max-[640px]:justify-start", !(canGoLive || night.status === "live") && "max-[640px]:hidden")}>
          {(canGoLive || night.status === "live") && <NightAction night={night} liveGameTitle={liveGameTitle} />}
        </div>
      )}
      {selection && <span className="relative z-10 flex w-8 shrink-0 justify-end"><NightMenu night={night} /></span>}
    </div>
  );
}
