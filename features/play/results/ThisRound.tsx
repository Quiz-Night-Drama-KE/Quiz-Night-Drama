import { useState } from "react";
import { AnswerDrumroll } from "@/features/live/venueQuestion/AnswerDrumroll";
import { useAnswerReveal } from "@/features/live/venueQuestion/useAnswerReveal";
import { cn } from "@/lib/utils";
import type { CurrentQuestion, PlayerView } from "@/lib/live/playerView";
import { submitAnswer } from "../actions";
import { CheckinCard } from "./CheckinCard";
import { QuestionCard } from "../game/QuestionCard";
import { ResultCard } from "./ResultCard";
import type { Status } from "../answers/SaveStatus";
import { LETTERS } from "../answers/answerTypes";
import { buzz } from "../playStyles";
import { FinalWait, QuestionClosed, RoundMarked } from "./StageStates";

type Props = { view: PlayerView; newestId: string | null; refresh: () => Promise<void> };

function OpenQuestions({ view, newestId, refresh }: Readonly<Props>) {
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const save = async (question: CurrentQuestion, value: string | string[]) => {
    setStatuses((current) => ({ ...current, [question.id]: { state: "saving" } }));
    const result = await submitAnswer(question.id, value);
    const status: Status = result.error ? { state: "error", message: result.error } : { state: "saved" };
    setStatuses((current) => ({ ...current, [question.id]: status }));
    if (!result.error) {
      buzz(30);
      await refresh();
    }
  };
  const question = view.current.at(-1);
  const result = question && view.result?.questionId === question.id ? view.result : null;
  // The same drumroll as the venue screen before the answer shows, so phones never give it away early.
  const reveal = useAnswerReveal(question?.id ?? null, !!result || view.leaderboardShown);
  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-sm text-ink-900">
          <p className="min-w-0 wrap-break-word text-ink-900">Round {(view.round?.number ?? 0) + 1}: {view.round?.topic}</p>
          {question?.number && view.round && view.round.questionCount > 0 && (
            <p className="shrink-0 font-semibold whitespace-nowrap text-ink-900">
              Question {question.number} of {view.round.questionCount}
            </p>
          )}
        </div>
        {question?.number && view.round && view.round.questionCount > 0 && (
          <div
            role="progressbar"
            aria-label="Round question progress"
            aria-valuemin={0}
            aria-valuemax={view.round.questionCount}
            aria-valuenow={question.number}
            aria-valuetext={`Question ${question.number} of ${view.round.questionCount}`}
            className="flex gap-1"
          >
            {/* One segment per question: done in ink, this one in magenta, the rest to come. */}
            {Array.from({ length: view.round.questionCount }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors duration-300",
                  index + 1 < (question.number ?? 0) ? "bg-ink-900" : index + 1 === question.number ? "bg-magenta-700" : "bg-ink-900/15",
                )}
              />
            ))}
          </div>
        )}
      </div>
      {/* Once the answer is shown: how the team did. Otherwise only the question being asked, like the venue screen. */}
      {/* The drumroll is the venue screen's moment; phones go straight to right or wrong. */}
      {reveal === "revealing" ? (
        <AnswerDrumroll className="justify-center justify-self-stretch px-4 py-5 text-[1.6rem]" />
      ) : result ? (
        <ResultCard result={result} myAnswer={question ? answerText(question) : null} />
      ) : question && view.leaderboardShown ? (
        <QuestionClosed team={view.team} myAnswer={answerText(question)} />
      ) : question && (
        <QuestionCard
          key={question.id}
          question={question}
          isNewest={question.id === newestId}
          isOpen
          clock={{ secondsLeft: view.secondsLeft, total: view.questionSeconds }}
          status={statuses[question.id]}
          onSave={(value) => void save(question, value)}
          team={view.team}
        />
      )}
    </div>
  );
}

/** The team's locked answer as words, a choice with its option letter ("B. Nairobi"), or null. */
export function answerText(question: CurrentQuestion): string | null {
  const parts = (Array.isArray(question.myAnswer) ? question.myAnswer : [question.myAnswer ?? ""]).filter((part) => part.trim() !== "");
  if (!parts.length) return null;
  const options = question.type === "button" || question.type === "checkbox" ? (question.options ?? []) : [];
  return parts.map((part) => (options.includes(part) ? `${LETTERS[options.indexOf(part)]}. ${part}` : part)).join(", ");
}

/** The phone's main view between the lobby and the end: the question being asked, or what happens next. */
export function ThisRound(props: Readonly<Props>) {
  const { view, refresh } = props;
  if (view.phase === "question") return <OpenQuestions {...props} />;
  if (view.phase === "marking") {
    return (
      <div className="grid gap-4">
        <RoundMarked roundNumber={view.round?.number ?? null} />
        {view.checkin && <CheckinCard key={view.round?.number} checkin={view.checkin} choice={view.checkinChoice} refresh={refresh} />}
      </div>
    );
  }
  return <FinalWait team={view.team} />;
}
