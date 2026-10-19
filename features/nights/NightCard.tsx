import { MapPinIcon } from "@/components/icons";
import Link from "next/link";
import { Chip } from "@/components/ui/badge";
import { formatLongDate } from "@/lib/nights/dates";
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

/** Drafts open in the library, played nights in past quizzes; live nights aren't links. */
function nightHref(night: Night): string | null {
  if (night.status === "draft") return `/library/${night.id}`;
  if (night.status === "played") return `/quizzes/${night.id}`;
  return null;
}

const CHIP_TONE = { neutral: "default", warning: "warning", success: "success" } as const;

export function NightCard({ night }: Readonly<{ night: Night }>) {
  const content = (
    <>
      <div className="flex items-start gap-3.5">
        <DateTile dateIso={night.night_date} />
        <div className="min-w-0 flex-1">
          <h3 className="mb-1 font-display text-lg leading-tight font-extrabold">{night.title}</h3>
          {night.venue && (
            <p className="flex items-center gap-1 text-[0.9rem] text-ink-600">
              <MapPinIcon aria-hidden className="size-4" />
              {night.venue}
            </p>
          )}
        </div>
        {night.status === "draft" && night.readiness && (
          <Chip variant={CHIP_TONE[night.readiness.labelTone]}>{night.readiness.label}</Chip>
        )}
        {night.status === "live" && <Chip variant="warning">Live now</Chip>}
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
    </>
  );
  const cardClass = "grid gap-3.5 rounded-lg border border-ink-200 bg-white p-4.5";
  const label = `${night.title}, ${formatLongDate(night.night_date)}`;

  const href = nightHref(night);
  if (href) {
    return (
      <Link
        href={href}
        aria-label={label}
        className={`${cardClass} transition-[border-color,box-shadow,translate] duration-(--duration-fast) hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)`}
      >
        {content}
      </Link>
    );
  }
  return (
    <article aria-label={label} className={cardClass}>
      {content}
    </article>
  );
}

export function NightGrid({ nights }: Readonly<{ nights: Night[] }>) {
  return (
    <ul className="grid gap-4 min-[700px]:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]">
      {nights.map((night) => (
        <li key={night.id}>
          <NightCard night={night} />
        </li>
      ))}
    </ul>
  );
}
