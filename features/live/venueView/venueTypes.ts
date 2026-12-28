import type { CheckinTally } from "@/lib/live/checkins";
import { type PodiumPlace, type RoundResults } from "@/lib/live/scoring";
import type { GamePhase } from "@/lib/live/state";
import type { MusicAsk } from "@/lib/questions/types";

export type VenueQuestion = {
  number: number;
  type: string;
  text: string;
  options: string[] | null;
  items: string[] | null;
  unit: string | null;
  musicAsk: MusicAsk | null;
  acceptsRange: boolean;
  answer: string | null;
  answerOrder: string[] | null;
  isBonus: boolean;
  optionCounts: { option: string; count: number; isCorrect: boolean }[] | null;
};

export type VenueTeam = { name: string; avatar: number; colour: number };


export type VenueFastTeam = VenueTeam;

export type VenuePodiumPlace = PodiumPlace & { mascots?: VenueTeam[] };

export type VenueRankingRow = { name: string; rank: number; roundScores: number[]; total: number };

export type VenueRankings = { rounds: { number: number; topic: string }[]; rows: VenueRankingRow[] };

export type VenueView = {
  gameId: string;
  phase: GamePhase;
  title: string;
  venue: string;
  pin: string;
  joinUrl: string;
  joinAddress: string;
  qrSvg: string | null;
  teams: VenueTeam[];
  maxTeams: number | null;
  playersPerTeam: number | null;
  round: { number: number; topic: string } | null;
  question: VenueQuestion | null;
  secondsLeft: number | null;
  questionSeconds: number;
  resultsShown: boolean;
  roundResults: RoundResults | null;
  reveal: VenuePodiumPlace | null;
  revealed: VenuePodiumPlace[];
  rankings: VenueRankings | null;
  openDisputes: number;
  fastest: VenueFastTeam[];
  checkin: CheckinTally | null;
};
