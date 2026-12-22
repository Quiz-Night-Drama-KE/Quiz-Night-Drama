import { runningGameTitle } from "@/features/live/queries";
import { LiveGameLinks } from "./LiveGameLinks";

/** The header's live status, only while a game is running: a pill from 860px, a magenta bar on phones. */
export async function LiveGameStatus({ layout }: Readonly<{ layout: "header" | "strip" }>) {
  const game = await runningGameTitle();
  return game ? <LiveGameLinks game={game} layout={layout} /> : null;
}
