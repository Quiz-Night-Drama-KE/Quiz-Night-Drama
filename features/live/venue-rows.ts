import { describeAnswer } from "@/lib/questions/storage";
import { scrambledItems } from "@/lib/live/scramble";
import { slideImageUrl } from "@/lib/storage/slideImages";
import { type PodiumPlace, podium } from "@/lib/live/scoring";
import { musicAsk } from "@/lib/questions/music";
import type { HostGame } from "./queries";
import type {
  VenueFastTeam,
  VenueLeaderboardRow,
  VenueQuestion,
  VenueTeam,
} from "./venue-types";

export const venueTeam = (team: HostGame["teams"][number]): VenueTeam => ({ name: team.name, avatar: team.avatar ?? 0, colour: team.colour ?? 0 });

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
export function revealedPlace(game: HostGame, openDisputes: number): PodiumPlace | null {
  if (game.phase !== "final" || game.revealStep === null || openDisputes) return null;
  return podium(game.standings).find((place) => place.place === game.revealStep) ?? null;
}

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
