import { useState } from "react";
import type { CurrentQuestion, PlayerView } from "@/lib/live/playerView";
import { submitAnswer } from "./actions";
import { QuestionCard } from "./QuestionCard";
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
  return (
    <div className="grid gap-3">
      <p className="text-sm text-ink-600">
        Round {(view.round?.number ?? 0) + 1}: {view.round?.topic}. You can change answers until the host ends the round.
      </p>
      {view.current.map((question) => (
        <QuestionCard key={question.id} question={question} isNewest={question.id === newestId} status={statuses[question.id]} onSave={(value) => void save(question, value)} />
      ))}
    </div>
  );
}

/** The "This round" tab: a waiting message, the open questions, or what happens next. */
export function ThisRound(props: Readonly<Props>) {
  switch (props.view.phase) {
    case "lobby":
      return <p>You’re in. Keep this page open: the host will start soon, and questions will appear here and on the screen.</p>;
    case "question":
      return <OpenQuestions {...props} />;
    case "marking":
      return <p>Round marked. Check your marks under Past rounds, and flag any you think are wrong.</p>;
    default:
      return <p>That’s the last round. Watch the screen for the winners.</p>;
  }
}
