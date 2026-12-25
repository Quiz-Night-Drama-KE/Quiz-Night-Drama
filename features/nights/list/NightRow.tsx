import Link from "next/link";
import { formatLongDate } from "@/lib/nights/dates";
import { cn } from "@/lib/utils";
import { NightMenu } from "./NightMenu";
import type { Night } from "../queries";
import { isSelectable, NightAction, nightQuestionCount, NightStatusChip, percentRightLabel, questionCountLabel, type NightCardProps, nightHref, SelectNightBox } from "./nightCardParts";

/** "Fri 18 Dec", unless the title already says the day and month (generated titles do). */
function compactDateUnlessInTitle(night: Night, date: Date): string | null {
  const month = date.toLocaleDateString("en-GB", { month: "short" });
  if (new RegExp(`\\b${date.getDate()}\\s+${month}`, "i").test(night.title)) return null;
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/**
 * The same night as a compact row, for the List view. Wider screens: date, title and venue, status, counts,
 * Go live and ⋮ in fixed columns. Phones: tick box, title and ⋮ on top, venue (and the date, when the title
 * doesn't carry it), then one line with the status chip and Go live.
 */
export function NightRow({ night, liveGameTitle, selection }: Readonly<NightCardProps>) {
  const canGoLive = night.status === "draft" && liveGameTitle !== undefined;
  const hasAction = canGoLive || night.status === "live";
  const href = nightHref(night);
  const label = `${night.title}, ${formatLongDate(night.night_date)}`;
  const date = new Date(`${night.night_date}T12:00:00`);
  const phoneDate = compactDateUnlessInTitle(night, date);
  // A draft's chip already says "30 of 35 questions"; phones skip the plain count that repeats it.
  const countRepeatsChip = night.status === "draft" && !!night.readiness;
  return (
    <div className={cn("relative flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 max-[640px]:items-start max-[640px]:gap-x-3", href && "hover:bg-ink-50")}>
      {/* Every row keeps the tick box's slot, so dates line up; the live night has none. */}
      {selection && <span className="flex w-5 shrink-0 max-[640px]:mt-0.5">{isSelectable(night) && <SelectNightBox night={night} selection={selection} />}</span>}
      <time dateTime={night.night_date} className="w-24 shrink-0 text-sm font-bold text-ink-600 tabular-nums max-[640px]:hidden">
        {date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
      </time>
      <div className="grid min-w-0 flex-1 basis-48 gap-0.5">
        <span className="font-bold wrap-break-word">
          {href ? (
            <Link href={href} aria-label={label} className="outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-(--color-focus-ring)">
              {night.title}
            </Link>
          ) : (
            night.title
          )}
        </span>
        <span className="truncate text-sm text-ink-600">
          {night.venue || "No venue"}
          {phoneDate && <span className="min-[641px]:hidden">, {phoneDate}</span>}
        </span>
      </div>
      {/* Fixed slots from tablet width up, so columns line up; on phones one line under the title, Go live at its end. */}
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 max-[640px]:order-2 max-[640px]:basis-full max-[640px]:ps-8">
        <span className="flex items-center min-[641px]:w-40">
          <NightStatusChip night={night} />
        </span>
        <span className={cn("text-sm whitespace-nowrap text-ink-600 tabular-nums min-[641px]:w-44", countRepeatsChip && "max-[640px]:hidden")}>
          {questionCountLabel(nightQuestionCount(night))}
          {percentRightLabel(night) && `, ${percentRightLabel(night)}`}
        </span>
        {/* Every row keeps the action's slot, so the chips line up whether or not a row has Go live. */}
        {(liveGameTitle !== undefined || night.status === "live") && (
          <div className={cn("relative z-10 flex w-28 shrink-0 justify-end max-[640px]:ms-auto max-[640px]:w-auto", !hasAction && "max-[640px]:hidden")}>
            {hasAction && <NightAction night={night} liveGameTitle={liveGameTitle} />}
          </div>
        )}
      </div>
      {selection && <span className="relative z-10 flex max-[640px]:-my-1 w-8 shrink-0 justify-end max-[640px]:order-1"><NightMenu night={night} /></span>}
    </div>
  );
}
