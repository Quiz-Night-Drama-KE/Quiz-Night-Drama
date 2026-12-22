import Link from "next/link";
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
 * Back to the running game from any page: the host controls (the venue screen opens from there).
 * In the header from 860px; a slim strip under the header on phones.
 */
export function LiveGameLinks({ title, layout }: LiveGameLinksProps) {
  const isHeader = layout === "header";
  return (
    <div className={cn("flex min-w-0 items-center gap-1", isHeader ? "hidden min-[860px]:flex" : "min-[860px]:hidden")}>
      <Link
        href="/live/game"
        className={cn(
          "flex min-h-9 min-w-0 items-center gap-2 rounded-pill border border-magenta-700/30 bg-white px-3 py-1.5 text-sm font-bold text-ink-900 transition-colors hover:border-magenta-700 hover:bg-ink-50 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)",
          !isHeader && "flex-1",
        )}
      >
        <LiveDot />
        <span className="text-magenta-700">Live</span>
        <span className={cn("truncate", isHeader && "max-w-[8rem] min-[1000px]:max-w-[14rem]")}>{title}</span>
        <span className="sr-only">: open the host controls</span>
      </Link>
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
