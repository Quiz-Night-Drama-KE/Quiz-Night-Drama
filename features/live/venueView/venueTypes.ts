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
  /** The correct answer, only once the host reveals it (null until then, even after time runs out). */
  answer: string | null;
  /** Put-in-order questions, once the host reveals the answer: the items in the right order (shown as the tiles, numbered). */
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


/** One of the first three teams to lock in an answer to the open question. */
/** One of the first teams to answer the open question. Only who, in order: no time or score. */
export type VenueFastTeam = VenueTeam;

/** One team on the final rankings board: its overall rank, a score per round (in round order) and the total. */
export type VenueRankingRow = { name: string; rank: number; roundScores: number[]; total: number };

/** The final rankings board: the night's rounds as columns, every team as a row in rank order. */
export type VenueRankings = { rounds: { number: number; topic: string }[]; rows: VenueRankingRow[] };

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
  /** After a round: whether the host has revealed its results. Until then the screen shows the check-in. */
  resultsShown: boolean;
  /** The round just marked: per team and question, only right or wrong, never the answers. */
  roundResults: RoundResults | null;
  /** During the break: the podium place the host has revealed, or null for the break screen. */
  reveal: PodiumPlace | null;
  /** Every podium place revealed so far, from the 2nd runner-up up to the latest (the last one is `reveal`). */
  revealed: PodiumPlace[];
  /** Once the winner is revealed: every team's score per round and in total, for the final rankings board. */
  rankings: VenueRankings | null;
  openDisputes: number;
  /** After a question's time is up and the host shows it: the leaderboard, or null. */
  /** While a question is open: the first 3 teams to lock in, fastest first (never whether they're right). */
  fastest: VenueFastTeam[];
  /** Between rounds: the "How's it going?" check-in and how many teams picked each answer. */
  checkin: CheckinTally | null;
};
