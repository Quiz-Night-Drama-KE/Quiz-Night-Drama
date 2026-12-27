"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeftIcon } from "@/components/icons";
import { Tooltip } from "@/components/ui/popovers/tooltip";
import type { RunningGameSummary } from "@/features/live/hostGameTypes";
import { cn } from "@/lib/utils";

/** The pulsing live dot: magenta, like the live chips elsewhere. */
function LiveDot({ onDark = false }: Readonly<{ onDark?: boolean }>) {
  return (
    <span aria-hidden className="relative flex size-2.5 shrink-0">
      <span className={cn("absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping", onDark ? "bg-white" : "bg-magenta-700")} />
      <span className={cn("relative size-2.5 rounded-full", onDark ? "bg-white" : "bg-magenta-700")} />
    </span>
  );
}

export const isLivePage = (pathname: string) => pathname.startsWith("/live");

type LiveGameLinksProps = Readonly<{ game: RunningGameSummary; layout: "header" | "strip" }>;

/**
 * The running game, from any page. In the header from 860px: "Live" and its stage, the title on hover. On phones a
 * magenta bar under the header, so the whole app reads as in live mode. On the host controls themselves it isn't a
 * link (you're there): the strip offers the way back to Nights instead, since the tab bar steps aside.
 */
export function LiveGameLinks({ game, layout }: LiveGameLinksProps) {
  const isHere = isLivePage(usePathname() ?? "");
  if (layout === "header") {
    const content = (
      <>
        <LiveDot />
        <span className="text-magenta-700">Live</span>
        <span className="text-ink-600 tabular-nums">{game.stage}</span>
      </>
    );
    const pill = "flex min-h-9 items-center gap-2 rounded-pill border px-3 py-1.5 text-sm font-bold whitespace-nowrap";
    return (
      <Tooltip content={game.title} className="hidden min-[860px]:inline-flex">
        {isHere ? (
          <span aria-current="page" className={cn(pill, "border-magenta-700/30 bg-magenta-50 text-ink-900")}>
            {content}
            <span className="sr-only">: {game.title}, the host controls</span>
          </span>
        ) : (
          <Link
            href="/live/game"
            className={cn(pill, "border-magenta-700/30 bg-white text-ink-900 transition-colors outline-none hover:border-magenta-700 hover:bg-ink-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)")}
          >
            {content}
            <span className="sr-only">: {game.title}, open the host controls</span>
          </Link>
        )}
      </Tooltip>
    );
  }
  const bar = "flex min-h-10 min-w-0 flex-1 items-center gap-2 text-sm font-bold text-white";
  const label = (
    <>
      <LiveDot onDark />
      <span className="min-w-0 truncate">
        Live: {game.title}, <span className="tabular-nums">{game.stage}</span>
      </span>
    </>
  );
  return (
    // min-w-0: as a flex item of the header, the strip would otherwise grow to its whole title and push the page sideways.
    <div className="-mx-4 flex min-w-0 basis-[calc(100%+2rem)] items-center gap-3 bg-magenta-700 px-4 min-[860px]:hidden">
      {isHere ? (
        <>
          <p className={bar}>{label}</p>
          <Link href="/nights" className="flex min-h-10 shrink-0 items-center gap-0.5 text-sm font-bold text-white underline-offset-3 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-white">
            <ChevronLeftIcon aria-hidden className="size-4" />
            Nights
          </Link>
        </>
      ) : (
        <Link href="/live/game" className={cn(bar, "outline-none focus-visible:outline-2 focus-visible:outline-white")}>
          {label}
          <span className="sr-only">: open the host controls</span>
        </Link>
      )}
    </div>
  );
}
