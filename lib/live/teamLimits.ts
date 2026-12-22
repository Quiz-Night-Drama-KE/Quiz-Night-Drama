import { z } from "zod";

/** The most teams a game allows, and the cap when the host sets no limit. */
export const MAX_TEAMS = 100;
export const MAX_PLAYERS_PER_TEAM = 20;

function optionalWholeNumber(max: number, message: string) {
  return z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : Number(value)),
    z.number(message).int(message).min(1, message).max(max, message).nullable(),
  );
}

/** Seconds per question when the host doesn't change it (also the database default). */
export const DEFAULT_QUESTION_SECONDS = 30;

/** How long teams get per question, chosen when going live. Blank keeps the night's own setting. */
const questionSeconds = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? null : Number(value)),
  z
    .number("Enter the seconds per question.")
    .int("Use a whole number of seconds.")
    .min(5, "Give teams at least 5 seconds.")
    .max(300, "Keep it to 300 seconds (5 minutes) or less.")
    .nullable(),
);

/** Limits a host may set before going live. Both are optional: blank means no limit. */
export const teamLimitsSchema = z.object({
  maxTeams: optionalWholeNumber(MAX_TEAMS, `Enter a number of teams from 1 to ${MAX_TEAMS}, or leave it blank.`),
  playersPerTeam: optionalWholeNumber(MAX_PLAYERS_PER_TEAM, `Enter players per team from 1 to ${MAX_PLAYERS_PER_TEAM}, or leave it blank.`),
  questionSeconds,
});

export type TeamLimits = { maxTeams: number | null; playersPerTeam: number | null };
