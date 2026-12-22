import { CalendarIcon, MapPinIcon, PlayIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * The frame every onboarding picture sits in. Pictures are drawn from the app's own parts, so they stay
 * sharp at any size and match the real screens. Sizes are relative, so they fit a narrow phone sheet
 * as well as the laptop pop-up. Decorative: the step's text says the same thing.
 */
export function Stage({ children, tint, className }: Readonly<{ children: React.ReactNode; tint: string; className?: string }>) {
  return (
    <div
      aria-hidden
      className={cn("grid aspect-[16/9] w-full place-items-center overflow-hidden rounded-xl border-[2.5px] border-ink-900 p-[6%] select-none", tint, className)}
    >
      {children}
    </div>
  );
}

/** A night's card in miniature. */
export function MiniNightCard({ title, venue, date, canGoLive }: Readonly<{ title: string; venue: string; date: string; canGoLive?: boolean }>) {
  return (
    <div className="grid w-full min-w-0 gap-1 rounded-lg border-2 border-ink-900 bg-white p-2 shadow-[0_3px_0_var(--ink-900)]">
      <p className="truncate font-display text-xs leading-tight font-extrabold">{title}</p>
      <p className="flex min-w-0 items-center gap-1 text-[0.65rem] text-ink-600">
        <MapPinIcon className="size-3 shrink-0" />
        <span className="truncate">{venue}</span>
        <CalendarIcon className="ms-1 size-3 shrink-0" />
        <span className="shrink-0">{date}</span>
      </p>
      {canGoLive && (
        <span className="inline-flex w-fit items-center gap-1 rounded-pill border-2 border-ink-900 bg-(--color-action-primary-bg) px-2 py-0.5 text-[0.65rem] font-bold text-white">
          <PlayIcon className="size-2.5" /> Go live
        </span>
      )}
    </div>
  );
}
