"use client";

import { ChevronDownIcon, LoaderCircleIcon, PencilIcon, PlusIcon, SparklesIcon, Trash2Icon } from "@/components/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Progress } from "@/components/ui/progress";
import { SortableList } from "@/components/ui/sortable-list";
import { fillRoundWithAi } from "@/features/ai/actions";
import { FormMessage } from "@/features/auth/FormMessage";
import { type EditorTarget, QuestionEditor } from "@/features/questions/QuestionEditor";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { describeAnswer } from "@/lib/questions/storage";
import { deleteQuestion, removeRound, reorderQuestions, reorderRounds } from "./actions";
import type { PlannedRound } from "./queries";

type RoundsSectionProps = { nightId: string; orgId: string; rounds: PlannedRound[] };

export function RoundsSection({ nightId, orgId, rounds }: RoundsSectionProps) {
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
  const [fillingRoundId, setFillingRoundId] = useState<string | null>(null);
  const [aiMessage, setAiMessage] = useState<{ roundId: string; text: string; isError: boolean } | null>(null);

  const fillWithAi = async (round: PlannedRound) => {
    setFillingRoundId(round.id);
    setAiMessage(null);
    const result = await fillRoundWithAi(nightId, round.id);
    setFillingRoundId(null);
    setAiMessage(
      result.error
        ? { roundId: round.id, text: result.error, isError: true }
        : { roundId: round.id, text: `${result.added} question${result.added === 1 ? "" : "s"} added. Review them in “To review” above.`, isError: false },
    );
  };
  const targetFor = (round: PlannedRound, existing?: EditorTarget["existing"]): EditorTarget => ({
    nightId,
    orgId,
    roundId: round.id,
    roundNumber: rounds.findIndex((entry) => entry.id === round.id) + 1,
    topic: round.topic,
    plannedCount: round.plannedCount,
    questionCount: round.questions.length,
    existing,
  });

  return (
    <>
      {rounds.length ? (
        <SortableList
          items={rounds}
          className="grid gap-2.5"
          itemLabel={(round) => `round ${round.topic}`}
          onReorder={async (ids) => (await reorderRounds(nightId, ids)).error}
          renderItem={(round, roundHandle, roundNumber) => {
            const have = round.questions.length;
            const left = Math.max(0, round.plannedCount - have);
            return (
              <div className="rounded-md border border-ink-200 bg-white">
                <div className="flex flex-wrap items-center gap-3 py-3 pr-4 pl-2">
                  {roundHandle}
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-pink-500 font-extrabold text-indigo-700 shadow-[0_0_0_2px_var(--white),0_0_0_3.5px_var(--indigo-700)]"
                  >
                    {roundNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold">
                      <span className="sr-only">Round {roundNumber}: </span>
                      {round.topic}
                    </h3>
                    <p className="text-sm text-ink-600">
                      {have} of {round.plannedCount} question{round.plannedCount === 1 ? "" : "s"}
                      {left ? "" : " (complete)"}
                    </p>
                    {left > 0 && (
                      <Progress aria-label={`Round ${roundNumber} questions`} value={round.questions.length} max={round.plannedCount} className="mt-1.5 max-w-55 [&_[data-slot=progress-indicator]]:bg-mint-400 [&_[data-slot=progress-track]]:h-1.5" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {left > 0 &&
                      (fillingRoundId === round.id ? (
                        <span role="status" className="flex items-center gap-1.5 text-sm text-ink-600">
                          <LoaderCircleIcon aria-hidden className="size-4 animate-spin" />
                          Writing questions…
                        </span>
                      ) : (
                        <Button variant="link" size="sm" disabled={!!fillingRoundId} onClick={() => fillWithAi(round)}>
                          <SparklesIcon aria-hidden />
                          Fill the remaining {left} with AI
                        </Button>
                      ))}
                    {left > 0 && (
                      <Button size="sm" disabled={fillingRoundId === round.id} onClick={() => setEditorTarget(targetFor(round))}>
                        <PlusIcon aria-hidden />
                        Add question
                      </Button>
                    )}
                    <ConfirmDialog
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label={`Remove round ${roundNumber}`} title="Remove round">
                          <Trash2Icon aria-hidden />
                        </Button>
                      }
                      title={`Remove round ${roundNumber}: ${round.topic}?`}
                      description={`This deletes the round and its ${have} question${have === 1 ? "" : "s"}. You can’t undo this.`}
                      confirmLabel="Remove round"
                      onConfirm={() => removeRound(nightId, round.id)}
                    />
                  </div>
                </div>
                {aiMessage?.roundId === round.id && (
                  <div className="px-4 pb-3">
                    {aiMessage.isError ? (
                      <FormMessage>{aiMessage.text}</FormMessage>
                    ) : (
                      <p role="status" className="rounded-md bg-success-bg px-3.5 py-2 text-[0.92rem] text-success">
                        {aiMessage.text}
                      </p>
                    )}
                  </div>
                )}
                {have > 0 && (
                  <Collapsible className="group border-t border-ink-200">
                    <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-1.5 px-4 py-2.5 text-[0.9rem] font-bold text-indigo-700 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-focus-ring)">
                      <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open:rotate-180" />
                      <span className="group-data-open:hidden">Show {have} question{have === 1 ? "" : "s"}</span>
                      <span className="hidden group-data-open:inline">Hide questions</span>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                    <SortableList
                      items={round.questions}
                      className="grid gap-1 px-2 pb-3"
                      itemLabel={(item) => `question “${item.question.text}”`}
                      onReorder={async (ids) => (await reorderQuestions(nightId, round.id, ids)).error}
                      renderItem={({ id, status, question }, questionHandle, questionNumber) => (
                          <div className="flex items-center gap-2 rounded-sm bg-white py-1 pr-2">
                            {questionHandle}
                            <span aria-hidden className="w-6 shrink-0 text-right text-sm font-bold text-ink-600 tabular-nums">
                              {questionNumber}.
                            </span>
                            <div className="min-w-0 flex-1">
                              <b className="block">
                                <span className="sr-only">Question {questionNumber}: </span>
                                {question.text}
                              </b>
                              <span className="flex flex-wrap items-center gap-2 text-sm text-ink-600">
                                <QuestionTypeChip type={question.type} />
                                {question.type !== "info" && describeAnswer(question)}
                              </span>
                            </div>
                            {status === "pending" && <Chip variant="warning">To review</Chip>}
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Edit “${question.text}”`}
                              title="Edit question"
                              onClick={() => setEditorTarget(targetFor(round, { id, question }))}
                            >
                              <PencilIcon aria-hidden />
                            </Button>
                            <ConfirmDialog
                              trigger={
                                <Button variant="ghost" size="icon-sm" aria-label={`Delete “${question.text}”`} title="Delete question">
                                  <Trash2Icon aria-hidden />
                                </Button>
                              }
                              title="Delete this question?"
                              description={`“${question.text}” will be removed from this quiz night. You can’t undo this.`}
                              confirmLabel="Delete question"
                              onConfirm={() => deleteQuestion(nightId, id)}
                            />
                          </div>
                      )}
                    />
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>
            );
          }}
        />
      ) : (
        <p className="text-ink-600">No rounds yet. Add your first one below.</p>
      )}
      <QuestionEditor target={editorTarget} onClose={() => setEditorTarget(null)} />
    </>
  );
}
