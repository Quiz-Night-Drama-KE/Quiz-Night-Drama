import { isMarkedCorrect } from "@/lib/live/scoring";
import type { AnswerOf } from "../host/hostHelpers";
import type { HostGame } from "../queries";

type RoundQuestion = HostGame["rounds"][number]["questions"][number];

/**
 * Whether a marked question deserves the host's eye: a typed answer (type answer or music) that a team filled
 * in but was marked wrong, where a misspelling may be worth a point, or one let through as a close match.
 * Picked answers are right or wrong as tapped.
 */
export function needsALook(item: RoundQuestion, teams: HostGame["teams"], answerOf: AnswerOf): boolean {
  if (item.question.type !== "typeanswer" && item.question.type !== "music") return false;
  return teams.some((team) => {
    const answer = answerOf(team.id, item.id);
    if (answer?.isCloseMatch) return true;
    const value = (answer?.payload as { value?: unknown } | null)?.value;
    const isFilledIn = Array.isArray(value) ? value.some(Boolean) : typeof value === "string" && value.trim() !== "";
    return isFilledIn && !isMarkedCorrect(answer);
  });
}
