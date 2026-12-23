import { describeAnswer } from "@/lib/questions/storage";
import { scrambledItems } from "@/lib/live/scramble";
import { slideImageUrl } from "@/lib/storage/slideImages";
import { type PodiumPlace, podium } from "@/lib/live/scoring";
import { musicAsk } from "@/lib/questions/music";
import type { HostGame } from "../queries";
import type {
  VenueFastTeam,
  VenueRankings,
  VenueQuestion,
  VenueTeam,
} from "./venueTypes";

export const venueTeam = (team: HostGame["teams"][number]): VenueTeam => ({ name: team.name, avatar: team.avatar ?? 0, colour: team.colour ?? 0 });

/** The host has revealed the open question's answer. Time running out only stops answers: the reveal waits for the host. */
function isClosed(game: HostGame): boolean {
  return game.leaderboardShown;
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
    answer: question.type !== "info" && question.type !== "reorder" && isClosed(game) ? describeAnswer(question) : null,
    answerOrder: question.type === "reorder" && isClosed(game) ? question.items : null,
    isBonus: (latest.multiplier ?? 1) > 1,
    optionCounts: optionCounts(game, latest),
  };
}

/** The podium place the host revealed. Final scores stay hidden until every flagged mark is settled. */
export function revealedPlace(game: HostGame, openDisputes: number): PodiumPlace | null {
  // A night that ended on the winner's reveal keeps the winner up.
  if ((game.phase !== "final" && game.phase !== "closed") || game.revealStep === null || openDisputes) return null;
  return podium(game.standings).find((place) => place.place === game.revealStep) ?? null;
}

/** Every place revealed so far, 2nd runner-up first, so the venue podium fills one step at a time. */
export function revealedPlaces(game: HostGame, openDisputes: number): PodiumPlace[] {
  const latest = revealedPlace(game, openDisputes);
  if (!latest) return [];
  return podium(game.standings)
    .filter((place) => place.place >= latest.place)
    .sort((a, b) => b.place - a.place);
}

/** Once the winner is out: every team in final order, with its score per marked round and the total. */
export function finalRankings(game: HostGame, openDisputes: number): VenueRankings | null {
  if (revealedPlace(game, openDisputes)?.place !== 1) return null;
  const rounds = [...game.roundResults].sort((a, b) => a.roundNumber - b.roundNumber);
  const scoreOf = new Map(rounds.flatMap((round) => round.rows.map((row) => [`${round.roundNumber}:${row.teamId}`, row.roundScore] as const)));
  return {
    rounds: rounds.map((round) => ({ number: round.roundNumber, topic: round.topic })),
    rows: game.standings.map((entry) => ({
      name: entry.name,
      rank: entry.rank,
      roundScores: rounds.map((round) => scoreOf.get(`${round.roundNumber}:${entry.teamId}`) ?? 0),
      total: entry.score,
    })),
  };
}

/** How many of the quickest teams the venue screen names while a question is open. */
export const FASTEST_COUNT = 4;

/** The first teams to lock in an answer to the open question, in order, while its clock runs. */
export function fastestTeams(game: HostGame): VenueFastTeam[] {
  if (game.phase !== "question" || game.leaderboardShown || !game.secondsLeft) return [];
  const latest = currentQuestion(game);
  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  const slot = round?.questions.find((item) => item.position === game.shown - 1);
  if (!latest || !slot || slot.question.type === "info") return [];
  const teamOf = new Map(game.teams.map((team) => [team.id, team]));
  return game.answers
    .filter((answer) => answer.questionId === slot.id && answer.answerMs != null && teamOf.has(answer.teamId))
    .sort((a, b) => (a.answerMs ?? 0) - (b.answerMs ?? 0))
    .slice(0, FASTEST_COUNT)
    .map((answer) => venueTeam(teamOf.get(answer.teamId)!));
}

/** Teams per option for a choice question once time is up, or for a poll at any time. */
function optionCounts(game: HostGame, slot: HostGame["rounds"][number]["questions"][number]): VenueQuestion["optionCounts"] {
  const { question } = slot;
  const isPoll = question.type === "info" && !!question.checkin?.on;
  const isChoice = question.type === "button" || question.type === "checkbox";
  if (!isPoll && !(isChoice && isClosed(game))) return null;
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
