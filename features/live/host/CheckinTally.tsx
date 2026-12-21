"use client";

import type { Question } from "@/lib/questions/types";
import type { AnswerOf } from "./hostHelpers";
import type { HostGame } from "../queries";

type CheckinTallyProps = {
  game: HostGame;
  questionId: string;
  slide: Extract<Question, { type: "info" }>;
  answerOf: AnswerOf;
};

/** How teams answered an info slide's check-in. Not scored. */
export function CheckinTally({ game, questionId, slide, answerOf }: Readonly<CheckinTallyProps>) {
  const options = slide.checkin?.on ? slide.checkin.options : [];
  if (!options.length) return <p className="text-sm text-ink-600">Not scored. Move on when you’re ready.</p>;
  const choices = game.teams.map((team) => (answerOf(team.id, questionId)?.payload as { value?: unknown } | undefined)?.value);
  return (
    <div className="grid gap-1.5">
      <p className="text-sm text-ink-600" aria-live="polite">
        Check-in: {choices.filter(Boolean).length} of {game.teams.length} teams answered. Not scored.
      </p>
      <ul className="grid gap-1">
        {options.map((option) => (
          <li key={option} className="flex justify-between border-b border-ink-100 py-1 tabular-nums">
            <span>{option}</span>
            <b>{choices.filter((choice) => choice === option).length}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
