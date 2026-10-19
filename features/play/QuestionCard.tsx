import { Chip } from "@/components/ui/badge";
import type { CurrentQuestion } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { AnswerControl } from "./AnswerControl";
import { SaveStatus, type Status } from "./SaveStatus";

type Props = { question: CurrentQuestion; isNewest: boolean; status?: Status; onSave: (value: string | string[]) => void };

/** One open question on the phone, with its answer control and save feedback. */
export function QuestionCard({ question, isNewest, status, onSave }: Readonly<Props>) {
  return (
    <section
      id={`question-${question.id}`}
      aria-label={question.number ? `Question ${question.number}` : question.text}
      className={cn("grid gap-2.5 rounded-md border border-ink-200 bg-white px-3.5 py-3", isNewest && "border-indigo-700 shadow-[inset_0_0_0_1px_var(--indigo-700)]")}
    >
      {isNewest && (
        <Chip variant="button" className="animate-in fade-in-0 zoom-in-95">
          New question
        </Chip>
      )}
      <p className="font-bold">
        {question.number ? `${question.number}. ` : ""}
        {question.text}
      </p>
      <AnswerControl question={question} onSave={onSave} />
      <SaveStatus status={status} />
    </section>
  );
}
