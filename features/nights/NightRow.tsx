import Link from "next/link";
import { Chip } from "@/components/ui/badge";
import { formatLongDate } from "@/lib/nights/dates";
import { cn } from "@/lib/utils";
import { CHIP_TONE, NightAction, type NightCardProps, nightHref } from "./nightCardParts";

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
        {night.imported && <Chip variant="outline">Imported</Chip>}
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
