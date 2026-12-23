/** Live game server actions, grouped by concern. Import from here. */
export { startGame, newPin, removeTeam } from "./startActions";
export { advance, abandonGame, revealPlace } from "./gameActions";
export { addTime, showLeaderboard, showRoundResults } from "./leaderboardActions";
export { setMark, setPoints, settleDispute } from "./markActions";
export { closeGame } from "./closeActions";
export type { ActionResult } from "./liveActionHelpers";
