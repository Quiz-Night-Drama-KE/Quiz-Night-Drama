import { runningGameTitle } from "@/features/live/queries";
import { LiveGameLinks } from "./LiveGameLinks";

export async function LiveGameStatus({ layout }: Readonly<{ layout: "header" | "strip" }>) {
  const game = await runningGameTitle();
  return game ? <LiveGameLinks game={game} layout={layout} /> : null;
}
