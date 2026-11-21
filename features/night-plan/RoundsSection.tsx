"use client";

import { useState } from "react";
import { fillRoundWithAi } from "@/features/ai/actions";
import { type EditorTarget, QuestionEditor } from "@/features/questions/QuestionEditor";
import { reorderRounds } from "./actions";
import type { PlannedRound } from "./queries";
import { type AiFillMessage, RoundCard } from "./RoundCard";
import { SortableList } from "@/components/ui/sortable-list";

type RoundsSectionProps = {
  nightId: string;
  orgId: string;
  rounds: PlannedRound[];
  /** Database questions available per round id, from the bank overview; missing when it couldn't be loaded. */
  bankCounts?: Record<string, number>;
};

export function RoundsSection({ nightId, orgId, rounds, bankCounts }: Readonly<RoundsSectionProps>) {
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
  const [fillingRoundId, setFillingRoundId] = useState<string | null>(null);
  const [aiMessage, setAiMessage] = useState<AiFillMessage | null>(null);

  const fillWithAi = async (round: PlannedRound) => {
    setFillingRoundId(round.id);
    setAiMessage(null);
    const result = await fillRoundWithAi(nightId, round.id);
    setFillingRoundId(null);
    if (result.error) {
      setAiMessage({ roundId: round.id, text: result.error, isError: true });
    } else {
      setAiMessage({
        roundId: round.id,
        text: `${result.added} question${result.added === 1 ? "" : "s"} added. Review them in “To review” above.`,
        isError: false,
      });
    }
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
          renderItem={(round, roundHandle, roundNumber) => (
            <RoundCard
              nightId={nightId}
              round={round}
              roundHandle={roundHandle}
              roundNumber={roundNumber}
              fillingRoundId={fillingRoundId}
              bankCount={bankCounts?.[round.id]}
              aiMessage={aiMessage}
              onFillWithAi={() => fillWithAi(round)}
              onAddQuestion={() => setEditorTarget(targetFor(round))}
              onEditQuestion={({ id, question }) => setEditorTarget(targetFor(round, { id, question }))}
            />
          )}
        />
      ) : (
        <p className="text-ink-600">No rounds yet. Use Add round to plan your first one.</p>
      )}
      <QuestionEditor target={editorTarget} onClose={() => setEditorTarget(null)} />
    </>
  );
}
