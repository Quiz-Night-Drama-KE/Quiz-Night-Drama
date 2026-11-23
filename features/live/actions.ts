/** Live game server actions, grouped by concern. Import from here. */
export { startGame, newPin, removeTeam } from "./startActions";
export { addTime, advance, abandonGame, revealPlace, showLeaderboard } from "./gameActions";
export { setMark, setPoints, settleDispute } from "./markActions";
export { closeGame } from "./closeActions";
export type { ActionResult } from "./liveActionHelpers";
