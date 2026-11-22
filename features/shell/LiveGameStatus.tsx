import Link from "next/link";
import { MonitorIcon } from "@/components/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { runningGameTitle } from "@/features/live/queries";
import { cn } from "@/lib/utils";

type LiveGameLinksProps = Readonly<{ title: string; layout: "header" | "strip" }>;

/** The pulsing live dot: magenta, like the live chips elsewhere. */
function LiveDot() {
  return (
    <span aria-hidden className="relative flex size-2.5 shrink-0">
      <span className="absolute inset-0 rounded-full bg-magenta-700 opacity-60 motion-safe:animate-ping" />
      <span className="relative size-2.5 rounded-full bg-magenta-700" />
    </span>
  );
}

/**
 * Back to the running game from any page: the host controls, and the venue screen in a new tab.
 * In the header from 860px; a slim strip under the header on phones.
 */
export function LiveGameLinks({ title, layout }: LiveGameLinksProps) {
  const isHeader = layout === "header";
  return (
    <div className={cn("flex min-w-0 items-center gap-1", isHeader ? "hidden min-[860px]:flex" : "min-[860px]:hidden")}>
      <Link
        href="/live/game"
        className={cn(
          "flex min-h-9 min-w-0 items-center gap-2 rounded-pill border border-magenta-700/30 bg-white px-3 py-1.5 text-sm font-bold text-ink-900 transition-colors hover:border-magenta-700 hover:bg-ink-50",
          !isHeader && "flex-1",
        )}
      >
        <LiveDot />
        <span className="text-magenta-700">Live</span>
        <span className={cn("truncate", isHeader && "max-w-[14rem]")}>{title}</span>
        <span className="sr-only">: open the host controls</span>
      </Link>
      <Tooltip content="Open the venue screen">
        <a
          href="/screen"
          target="_blank"
          rel="noopener"
          aria-label="Open the venue screen (new tab)"
          className="grid size-9 shrink-0 place-items-center rounded-pill text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900"
        >
          <MonitorIcon aria-hidden className="size-4.5" />
        </a>
      </Tooltip>
    </div>
  );
}

/** The header's live status, only while a game is running. */
export async function LiveGameStatus({ layout }: Readonly<{ layout: LiveGameLinksProps["layout"] }>) {
  const title = await runningGameTitle();
  if (!title) return null;
  if (layout === "header") return <LiveGameLinks title={title} layout="header" />;
  return (
    <div className="-mx-4 basis-[calc(100%+2rem)] border-t border-ink-200 px-4 pt-1.5 min-[860px]:hidden">
      <LiveGameLinks title={title} layout="strip" />
    </div>
  );
}
