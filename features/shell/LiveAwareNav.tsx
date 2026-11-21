import { hasRunningGame } from "@/features/live/queries";
import { TabBar, TopNav } from "./MainNav";

/** The top navigation, marking Go live while a game is running. */
export async function LiveAwareTopNav() {
  return <TopNav isLive={await hasRunningGame()} />;
}

/** The phone tab bar, marking Go live while a game is running. */
export async function LiveAwareTabBar() {
  return <TabBar isLive={await hasRunningGame()} />;
}
