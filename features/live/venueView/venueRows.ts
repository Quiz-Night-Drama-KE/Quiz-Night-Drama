import { describeAnswer } from "@/lib/questions/storage";
import { scrambledItems } from "@/lib/live/scramble";
import { type PodiumPlace, podium } from "@/lib/live/scoring";
import { musicAsk } from "@/lib/questions/music";
import type { HostGame } from "../queries";
import type {
  VenueFastTeam,
  VenueRankings,
  VenueQuestion,
  VenuePodiumPlace,
  VenueTeam,
} from "./venueTypes";

export const venueTeam = (team: Pick<HostGame["teams"][number], "name"> & Partial<Pick<HostGame["teams"][number], "avatar" | "colour">>): VenueTeam => ({ name: team.name, avatar: team.avatar ?? 0, colour: team.colour ?? 0 });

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
  return {
    number: revealed.length,
    type: question.type,
    text: question.text,
    options: question.type === "button" || question.type === "checkbox" ? question.options : null,
    items: question.type === "reorder" ? scrambledItems(question.items, latest.id) : null,
    unit: question.type === "range" ? (question.unit ?? null) : null,
    musicAsk: question.type === "music" ? musicAsk(question) : null,
    acceptsRange: question.type === "range" && question.min < question.max,
    answer: question.type !== "reorder" && isClosed(game) ? describeAnswer(question) : null,
    answerOrder: question.type === "reorder" && isClosed(game) ? question.items : null,
    isBonus: (latest.multiplier ?? 1) > 1,
    optionCounts: optionCounts(game, latest),
  };
}

/** The podium place the host revealed. Final scores stay hidden until every flagged mark is settled. */
/** The place's teams' mascots, in the order the place names them. */
function withMascots(game: HostGame, place: PodiumPlace): VenuePodiumPlace {
  const teamOf = new Map((game.teams ?? []).map((team) => [team.name, team]));
  return { ...place, mascots: place.teams.map((name) => venueTeam(teamOf.get(name) ?? { name })) };
}

export function revealedPlace(game: HostGame, openDisputes: number): VenuePodiumPlace | null {
  // A night that ended on the winner's reveal keeps the winner up.
  if ((game.phase !== "final" && game.phase !== "closed") || game.revealStep === null || openDisputes) return null;
  const place = podium(game.standings).find((entry) => entry.place === game.revealStep);
  return place ? withMascots(game, place) : null;
}

/** Every place revealed so far, 2nd runner-up first, so the venue podium fills one step at a time. */
export function revealedPlaces(game: HostGame, openDisputes: number): VenuePodiumPlace[] {
  const latest = revealedPlace(game, openDisputes);
  if (!latest) return [];
  return podium(game.standings)
    .filter((place) => place.place >= latest.place)
    .sort((a, b) => b.place - a.place)
    .map((place) => withMascots(game, place));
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

/** The first teams to lock in an answer to the open question, in order: they stay up after time runs out, until the answer is revealed. */
export function fastestTeams(game: HostGame): VenueFastTeam[] {
  if (game.phase !== "question" || game.leaderboardShown) return [];
  const latest = currentQuestion(game);
  const round = game.rounds.find((entry) => entry.number === game.currentRound);
  const slot = round?.questions.find((item) => item.position === game.shown - 1);
  if (!latest || !slot) return [];
  const teamOf = new Map(game.teams.map((team) => [team.id, team]));
  return game.answers
    .filter((answer) => answer.questionId === slot.id && answer.answerMs != null && teamOf.has(answer.teamId))
    .sort((a, b) => (a.answerMs ?? 0) - (b.answerMs ?? 0))
    .slice(0, FASTEST_COUNT)
    .map((answer) => venueTeam(teamOf.get(answer.teamId)!));
}

/** Teams per option for a choice question once time is up. */
function optionCounts(game: HostGame, slot: HostGame["rounds"][number]["questions"][number]): VenueQuestion["optionCounts"] {
  const { question } = slot;
  if ((question.type !== "button" && question.type !== "checkbox") || !isClosed(game)) return null;
  const { options } = question;
  const correct = question.type === "button" ? [question.answer] : question.type === "checkbox" ? question.answers : [];
  const picks = (game.answers ?? [])
    .filter((answer) => answer.questionId === slot.id)
    .flatMap((answer) => {
      const value = (answer.payload as { value?: unknown } | null)?.value;
      return Array.isArray(value) ? value : [value];
    });
  return options.map((option) => ({ option, count: picks.filter((pick) => pick === option).length, isCorrect: correct.includes(option) }));
}
