import "server-only";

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
};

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
  teams: string[];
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
    teams: game.teams.map((team) => team.name),
    maxTeams: game.maxTeams,
    playersPerTeam: game.playersPerTeam,
    round: game.phase === "lobby" || !round ? null : { number: round.number, topic: round.topic },
    question: currentQuestion(game),
    secondsLeft: game.secondsLeft,
    questionSeconds: game.questionSeconds,
    roundResults: game.phase === "marking" ? (game.roundResults.find((entry) => entry.roundNumber === game.currentRound) ?? null) : null,
    reveal: revealedPlace(game, openDisputes),
    openDisputes,
  };
}
