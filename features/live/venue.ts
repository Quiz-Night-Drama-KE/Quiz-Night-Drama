import "server-only";

import { checkinTally } from "@/lib/live/checkins";
import QRCode from "qrcode";
import { getRunningGame } from "./queries";
import { joinAddressOf, joinUrlFor } from "./venue-join";
import type { VenueView } from "./venue-types";
import {
  currentQuestion,
  fastestTeams,
  leaderboardRows,
  LEADERBOARD_SIZE,
  revealedPlace,
  venueTeam,
} from "./venue-rows";

export * from "./venue-types";
export * from "./venue-join";
export * from "./venue-rows";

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
