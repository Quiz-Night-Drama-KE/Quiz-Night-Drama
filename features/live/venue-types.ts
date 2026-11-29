import type { CheckinTally } from "@/lib/live/checkins";
import { type PodiumPlace, type RoundResults } from "@/lib/live/scoring";
import type { GamePhase } from "@/lib/live/state";
import type { MusicAsk } from "@/lib/questions/types";

export type VenueQuestion = {
  number: number | null;
  type: string;
  text: string;
  body: string | null;
  options: string[] | null;
  items: string[] | null;
  unit: string | null;
  imageUrl: string | null;
  hasCheckin: boolean;
  /** Music: what teams name. The clip plays from the host's device, so the screen never gets the video. */
  musicAsk: MusicAsk | null;
  /** Range questions: whether near misses count, or only the exact number (a year, a count). */
  acceptsRange: boolean;
  /** The correct answer, only once the question's time is up (null while teams can still answer). */
  answer: string | null;
  /** Put-in-order questions, once time is up: the items in the right order (shown as the tiles, numbered). */
  answerOrder: string[] | null;
  /** Double points: the night's final question, when the host turned the bonus on. */
  isBonus: boolean;
  /**
   * How the room answered: teams per option, in the options' order. For choice questions once time is
   * up; for a poll (an info slide's check-in) live, since nothing is right or wrong. Null otherwise.
   */
  optionCounts: { option: string; count: number; isCorrect: boolean }[] | null;
};

/** A team as the venue screen shows it: name, avatar (0–14) and colour (0–7). */
export type VenueTeam = { name: string; avatar: number; colour: number };

/** A leaderboard line on the venue screen. */
export type VenueLeaderboardRow = VenueTeam & {
  rank: number;
  score: number;
  /** Places moved since the last question: positive up, negative down. */
  move: number;
  /** Tied on points with the team above: how much slower (ms), shown as "+3.1s". */
  behindMs: number | null;
};

/** One of the first three teams to lock in an answer to the open question. */
export type VenueFastTeam = VenueTeam & { answerMs: number; score: number };

/** What the venue screen shows. Never includes a correct answer while teams can still answer. */
export type VenueView = {
  gameId: string;
  phase: GamePhase;
  title: string;
  venue: string;
  pin: string;
  joinUrl: string;
  /** The join address without "https://" or the PIN, short enough to read out: "quiznightdrama.co.ke/join". */
  joinAddress: string;
  qrSvg: string | null;
  teams: VenueTeam[];
  maxTeams: number | null;
  playersPerTeam: number | null;
  round: { number: number; topic: string } | null;
  question: VenueQuestion | null;
  /** The newest question's clock: seconds left (null outside a question) out of the night's seconds per question. */
  secondsLeft: number | null;
  questionSeconds: number;
  /** The round just marked: per team and question, only right or wrong, never the answers. */
  roundResults: RoundResults | null;
  /** During the break: the podium place the host has revealed, or null for the break screen. */
  reveal: PodiumPlace | null;
  openDisputes: number;
  /** After a question's time is up and the host shows it: the leaderboard, or null. */
  leaderboard: VenueLeaderboardRow[] | null;
  /** While a question is open: the first 3 teams to lock in, fastest first (never whether they're right). */
  fastest: VenueFastTeam[];
  /** Between rounds: the "How's it going?" check-in and how many teams picked each answer. */
  checkin: CheckinTally | null;
};
