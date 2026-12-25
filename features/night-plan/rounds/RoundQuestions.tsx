"use client";

import { ChevronDownIcon } from "@/components/icons";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/layout/collapsible";
import type { PlannedQuestion, PlannedRound } from "../queries";
import { RoundQuestionRow } from "./RoundQuestionRow";
import { plural } from "@/lib/format/plural";

type RoundQuestionsProps = {
  nightId: string;
  round: PlannedRound;
  onEdit: (item: PlannedQuestion) => void;
  /** Open on arrival, e.g. right after AI added questions, so they're in view. */
  defaultOpen?: boolean;
};

/** A round's questions, collapsed by default, in the order they'll be asked. */
export function RoundQuestions({
  nightId,
  round,
  onEdit,
  defaultOpen = false,
}: Readonly<RoundQuestionsProps>) {
  const have = round.questions.length;
  return (
    <Collapsible
      defaultOpen={defaultOpen}
      className="group border-t border-ink-200"
    >
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-1.5 px-4 py-2.5 text-[0.9rem] font-bold text-indigo-700 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-focus-ring)">
        <ChevronDownIcon
          aria-hidden
          className="size-4 transition-transform group-data-open:rotate-180"
        />
        <span className="group-data-open:hidden">
          Show {plural(have, "question")}
        </span>
        <span className="hidden group-data-open:inline">Hide questions</span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="grid divide-y divide-ink-100 px-2 pb-2">
          {round.questions.map((item, index) => (
            <li key={item.id}>
              <RoundQuestionRow
                nightId={nightId}
                item={item}
                questionNumber={index + 1}
                onEdit={() => onEdit(item)}
              />
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}
