import "server-only";

import { checkinTally, gameCheckin } from "@/lib/live/checkins";
import QRCode from "qrcode";
import { getRunningGame, type HostGame } from "../queries";
import { joinAddressOf, joinUrlFor } from "./venueJoin";
import type { VenueView } from "./venueTypes";
import {
  currentQuestion,
  fastestTeams,
  finalRankings,
  revealedPlaces,
  revealedPlace,
  venueTeam,
} from "./venueRows";

export * from "./venueTypes";
export * from "./venueJoin";
export * from "./venueRows";

/** The break's check-in with its tally, or null when the night has none this break. */
function checkinTallyFor(game: HostGame) {
  const checkin = gameCheckin(game, game.currentRound);
  return checkin ? checkinTally(checkin, game.checkinCounts ?? []) : null;
}

export async function getVenueView(): Promise<VenueView | null> {
  const game = await getRunningGame({ recentWinner: true });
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
    resultsShown: game.phase === "marking" && game.leaderboardShown,
    roundResults: game.phase === "marking" ? (game.roundResults.find((entry) => entry.roundNumber === game.currentRound) ?? null) : null,
    reveal: revealedPlace(game, openDisputes),
    revealed: revealedPlaces(game, openDisputes),
    rankings: finalRankings(game, openDisputes),
    openDisputes,
    fastest: fastestTeams(game),
    checkin: game.phase === "marking" ? checkinTallyFor(game) : null,
  };
}
