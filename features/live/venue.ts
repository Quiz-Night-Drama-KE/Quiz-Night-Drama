import "server-only";

import { checkinTally, type CheckinTally } from "@/lib/live/checkins";
import { describeAnswer } from "@/lib/questions/storage";
import { headers } from "next/headers";
import { networkInterfaces } from "node:os";
import QRCode from "qrcode";
import { scrambledItems } from "@/lib/live/scramble";
import { slideImageUrl } from "@/lib/storage/slideImages";
import { type PodiumPlace, podium, type RoundResults } from "@/lib/live/scoring";
import type { GamePhase } from "@/lib/live/state";
import { musicAsk } from "@/lib/questions/music";
import type { MusicAsk } from "@/lib/questions/types";
import { getRunningGame, type HostGame } from "./queries";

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

/** The join link without its scheme or query, for reading out on screen. */
function joinAddressOf(joinUrl: string): string {
  const url = new URL(joinUrl);
  return url.host + url.pathname;
}

/**
 * True for addresses only reachable on this computer or local network (localhost, a Mac's
 * name.local, or a private IP like 192.168.x.x), which the dev server serves over plain http.
 */
export function isLocalHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name.endsWith(".local") || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(name);
}

/** True for addresses that only reach this computer itself (localhost, 127.x): a phone can't use them. */
export function isLoopbackHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "").toLowerCase();
  return name === "localhost" || name.startsWith("127.") || name === "[::1]";
}

/** This computer's address on the local network (e.g. 192.168.100.27), or null when it has none. */
export function lanAddress(interfaces = networkInterfaces()): string | null {
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) return entry.address;
    }
  }
  return null;
}

/**
 * The address teams type or scan to join. Testing locally with the venue screen open on localhost,
 * a phone can't reach "localhost" (to the phone that means itself), so the laptop's network address
 * is used instead. A deployed site has a real address and is never changed.
 */
export async function joinUrlFor(pin: string): Promise<string> {
  const requestHeaders = await headers();
  let host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "";
  if (process.env.NODE_ENV !== "production" && isLoopbackHost(host)) {
    const lan = lanAddress();
    const port = host.match(/:(\d+)$/)?.[1];
    if (lan) host = port ? `${lan}:${port}` : lan;
  }
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (isLocalHost(host) ? "http" : "https");
  return `${protocol}://${host}/join?pin=${pin}`;
}

export function currentQuestion(game: HostGame): VenueQuestion | null {
  if (game.phase !== "question") return null;
  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  const revealed = round?.questions.filter((item) => item.position < game.shown) ?? [];
  const latest = revealed.at(-1);
  if (!latest) return null;
  const { question } = latest;
  const number = question.type === "info" ? null : revealed.filter((item) => item.question.type !== "info").length;
  return {
    number,
    type: question.type,
    text: question.text,
    body: question.type === "info" ? question.body : null,
    options: question.type === "button" || question.type === "checkbox" ? question.options : null,
    items: question.type === "reorder" ? scrambledItems(question.items, latest.id) : null,
    unit: question.type === "range" ? (question.unit ?? null) : null,
    imageUrl: question.type === "info" ? slideImageUrl(question.image) : null,
    hasCheckin: question.type === "info" && !!question.checkin?.on,
    musicAsk: question.type === "music" ? musicAsk(question) : null,
    acceptsRange: question.type === "range" && question.min < question.max,
    answer: question.type !== "info" && question.type !== "reorder" && game.secondsLeft === 0 ? describeAnswer(question) : null,
    answerOrder: question.type === "reorder" && game.secondsLeft === 0 ? question.items : null,
    isBonus: (latest.multiplier ?? 1) > 1,
    optionCounts: optionCounts(game, latest),
  };
}

/** The podium place the host revealed. Final scores stay hidden until every flagged mark is settled. */
function revealedPlace(game: HostGame, openDisputes: number): PodiumPlace | null {
  if (game.phase !== "final" || game.revealStep === null || openDisputes) return null;
  return podium(game.standings).find((place) => place.place === game.revealStep) ?? null;
}

export async function getVenueView(): Promise<VenueView | null> {
  const game = await getRunningGame();
  if (!game) return null;
  const joinUrl = await joinUrlFor(game.pin);
  const openDisputes = game.disputes.filter((dispute) => dispute.status === "open").length;
  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  return {
    gameId: game.id,
    phase: game.phase,
    title: game.title,
    venue: game.venue,
    pin: game.pin,
    joinUrl,
    joinAddress: joinAddressOf(joinUrl),
    qrSvg:
      game.phase === "lobby"
        ? await QRCode.toString(joinUrl, {
            type: "svg",
            margin: 1,
            color: { dark: "#1C1A2B", light: "#FFFFFF" },
          })
        : null,
    teams: game.teams.map(venueTeam),
    maxTeams: game.maxTeams,
    playersPerTeam: game.playersPerTeam,
    round: game.phase === "lobby" || !round ? null : { number: round.number, topic: round.topic },
    question: currentQuestion(game),
    secondsLeft: game.secondsLeft,
    questionSeconds: game.questionSeconds,
    roundResults: game.phase === "marking" ? (game.roundResults.find((entry) => entry.roundNumber === game.currentRound) ?? null) : null,
    reveal: revealedPlace(game, openDisputes),
    openDisputes,
    leaderboard: game.phase === "question" && game.leaderboardShown ? leaderboardRows(game) : null,
    fastest: fastestTeams(game),
    checkin: game.phase === "marking" ? checkinTally(game.id, game.currentRound, game.checkinCounts ?? []) : null,
  };
}

const venueTeam = (team: HostGame["teams"][number]): VenueTeam => ({ name: team.name, avatar: team.avatar ?? 0, colour: team.colour ?? 0 });

/** How many teams the leaderboard shows: enough to matter, few enough to read across a room. */
export const LEADERBOARD_SIZE = 8;

/** The top teams after the latest question, with movement and time gaps on tied points. */
export function leaderboardRows(game: HostGame): VenueLeaderboardRow[] {
  const teamOf = new Map(game.teams.map((team) => [team.id, team]));
  return game.leaderboard.slice(0, LEADERBOARD_SIZE).map((row) => {
    const team = teamOf.get(row.teamId);
    return { ...venueTeam(team ?? { id: row.teamId, name: row.name }), name: row.name, rank: row.rank, score: row.score, move: row.move, behindMs: row.behindMs };
  });
}

/** The first 3 teams to lock in an answer to the open question, while its clock runs. */
export function fastestTeams(game: HostGame): VenueFastTeam[] {
  if (game.phase !== "question" || game.leaderboardShown || !game.secondsLeft) return [];
  const latest = currentQuestion(game);
  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  const slot = round?.questions.find((item) => item.position === game.shown - 1);
  if (!latest || !slot || slot.question.type === "info") return [];
  const teamOf = new Map(game.teams.map((team) => [team.id, team]));
  const scoreOf = new Map(game.standings.map((entry) => [entry.teamId, entry.score]));
  return game.answers
    .filter((answer) => answer.questionId === slot.id && answer.answerMs != null && teamOf.has(answer.teamId))
    .sort((a, b) => (a.answerMs ?? 0) - (b.answerMs ?? 0))
    .slice(0, 3)
    .map((answer) => ({ ...venueTeam(teamOf.get(answer.teamId)!), answerMs: answer.answerMs ?? 0, score: scoreOf.get(answer.teamId) ?? 0 }));
}

/** Teams per option for a choice question once time is up, or for a poll at any time. */
function optionCounts(game: HostGame, slot: HostGame["rounds"][number]["questions"][number]): VenueQuestion["optionCounts"] {
  const { question } = slot;
  const isPoll = question.type === "info" && !!question.checkin?.on;
  const isChoice = question.type === "button" || question.type === "checkbox";
  if (!isPoll && !(isChoice && game.secondsLeft === 0)) return null;
  const options: string[] = question.type === "info" ? (question.checkin?.options ?? []) : question.type === "button" || question.type === "checkbox" ? question.options : [];
  const correct = question.type === "button" ? [question.answer] : question.type === "checkbox" ? question.answers : [];
  const picks = (game.answers ?? [])
    .filter((answer) => answer.questionId === slot.id)
    .flatMap((answer) => {
      const value = (answer.payload as { value?: unknown } | null)?.value;
      return Array.isArray(value) ? value : [value];
    });
  return options.map((option) => ({ option, count: picks.filter((pick) => pick === option).length, isCorrect: correct.includes(option) }));
}

