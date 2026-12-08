import { useState } from "react";
import { AnswerDrumroll } from "@/features/live/AnswerDrumroll";
import { useAnswerReveal } from "@/features/live/useAnswerReveal";
import type { CurrentQuestion, PlayerView } from "@/lib/live/playerView";
import { submitAnswer } from "./actions";
import { CheckinCard } from "./CheckinCard";
import { QuestionCard } from "./QuestionCard";
import { ResultCard } from "./ResultCard";
import type { Status } from "./SaveStatus";

type Props = { view: PlayerView; newestId: string | null; refresh: () => Promise<void> };

function OpenQuestions({ view, newestId, refresh }: Readonly<Props>) {
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const save = async (question: CurrentQuestion, value: string | string[]) => {
    setStatuses((current) => ({ ...current, [question.id]: { state: "saving" } }));
    const result = await submitAnswer(question.id, value);
    const status: Status = result.error ? { state: "error", message: result.error } : { state: "saved" };
    setStatuses((current) => ({ ...current, [question.id]: status }));
    if (!result.error) await refresh();
  };
  const question = view.current.at(-1);
  // When the host's question closes, the same drumroll as the venue screen plays before the team's result.
  const stage = useAnswerReveal(question?.id ?? null, view.leaderboardShown);
  const result = question && view.result?.questionId === question.id ? view.result : null;
  return (
    <div className="grid gap-3">
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-sm text-ink-600">
          <p className="min-w-0 break-words">Round {(view.round?.number ?? 0) + 1}: {view.round?.topic}</p>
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
            className="h-1.5 overflow-hidden rounded-full bg-ink-100"
          >
            <div
              className="h-full rounded-full bg-indigo-700 transition-[width] duration-300"
              style={{ width: `${(question.number / view.round.questionCount) * 100}%` }}
            />
          </div>
        )}
      </div>
      {/* Once the answer is shown: how the team did. Otherwise only the question being asked, like the venue screen. */}
      {result && stage !== "revealing" ? (
        <ResultCard result={result} />
      ) : question && view.leaderboardShown ? (
        stage === "revealing" ? (
          <AnswerDrumroll size="phone" />
        ) : (
          <p role="status">This question is closed. Watch the screen for the next one.</p>
        )
      ) : question && (
        <QuestionCard
          key={question.id}
          question={question}
          isNewest={question.id === newestId}
          isOpen
          clock={{ secondsLeft: view.secondsLeft, total: view.questionSeconds }}
          status={statuses[question.id]}
          onSave={(value) => void save(question, value)}
        />
      )}
    </div>
  );
}

/** The phone's main view: a waiting message, the question being asked, or what happens next. */
export function ThisRound(props: Readonly<Props>) {
  switch (props.view.phase) {
    case "lobby":
      return <p>You’re in. Keep this page open: the host will start soon, and questions will appear here and on the screen.</p>;
    case "question":
      return <OpenQuestions {...props} />;
    case "marking":
      return (
        <div className="grid gap-3">
          <p>Round marked. Watch the screen for the scores.</p>
          <CheckinCard gameId={props.view.gameId} roundNumber={props.view.round?.number ?? 0} choice={props.view.checkinChoice} refresh={props.refresh} />
        </div>
      );
    default:
      return <p>That’s the last round. Watch the screen for the winners.</p>;
  }
}
