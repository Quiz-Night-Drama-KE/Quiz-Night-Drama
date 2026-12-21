"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fillRoundWithAi } from "@/features/ai/actions";
import { requestReview } from "../review/reviewRequest";
import {
  type EditorTarget,
  QuestionEditor,
} from "@/features/questions/editor/QuestionEditor";
import { reorderRounds } from "../actions";
import type { PlannedRound } from "../queries";
import { type AiFillMessage, RoundCard } from "./RoundCard";
import { SortableList } from "@/components/ui/layout/sortable-list";

type RoundsSectionProps = {
  nightId: string;
  orgId: string;
  rounds: PlannedRound[];
};

export function RoundsSection({
  nightId,
  orgId,
  rounds,
}: Readonly<RoundsSectionProps>) {
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
  const [fillingRoundId, setFillingRoundId] = useState<string | null>(null);
  const router = useRouter();
  const [aiMessage, setAiMessage] = useState<AiFillMessage | null>(null);

  const fillWithAi = async (round: PlannedRound) => {
    setFillingRoundId(round.id);
    setAiMessage(null);
    const result = await fillRoundWithAi(nightId, round.id);
    setFillingRoundId(null);
    // Show the new questions straight away, and open the review on them.
    router.refresh();
    if (!result.error) requestReview(round.id);
    if (result.error) {
      setAiMessage({ roundId: round.id, text: result.error, isError: true });
    } else {
      setAiMessage({
        roundId: round.id,
        text: `AI added ${result.added} question${result.added === 1 ? "" : "s"} to this round. Check them in the review window: each needs your approval before the night can go live.`,
        isError: false,
      });
    }
  };
  const targetFor = (
    round: PlannedRound,
    existing?: EditorTarget["existing"],
  ): EditorTarget => ({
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
              aiMessage={aiMessage}
              onFillWithAi={() => fillWithAi(round)}
              onAddQuestion={() => setEditorTarget(targetFor(round))}
              onEditQuestion={({ id, question }) =>
                setEditorTarget(targetFor(round, { id, question }))
              }
            />
          )}
        />
      ) : (
        <p className="text-ink-600">
          No rounds yet. Use Add round to plan your first one.
        </p>
      )}
      <QuestionEditor
        target={editorTarget}
        onClose={() => setEditorTarget(null)}
      />
    </>
  );
}
