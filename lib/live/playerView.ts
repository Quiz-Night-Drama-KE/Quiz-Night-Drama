/**
 * A team's view of a live game, built from the player_game_data row. Import from here.
 */
export type {
  CurrentQuestion,
  MarkedQuestion,
  PlayerResult,
  PlayerView,
} from "./player-view/schema";
export { buildPlayerView } from "./player-view/build";
