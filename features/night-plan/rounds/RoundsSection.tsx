"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { requestReview } from "../review/reviewRequest";
import { fillRoundWithProgress } from "../review/fillProgress";
import { FillRoundDialog } from "./FillRoundDialog";
import {
  type EditorTarget,
  QuestionEditor,
} from "@/features/questions/editor/QuestionEditor";
import { reorderRounds } from "../actions";
import type { AllowanceNote } from "@/lib/ai/allowance";
import type { PlannedRound } from "../queries";
import { type AiFillMessage, RoundCard } from "./RoundCard";
import { SortableList } from "@/components/ui/layout/sortable-list";
import { plural } from "@/lib/format/plural";

type RoundsSectionProps = {
  nightId: string;
  rounds: PlannedRound[];
  /** Today's AI allowance, when it's low or used up. */
  aiNote?: AllowanceNote | null;
};

export function RoundsSection({
  nightId,
  rounds,
  aiNote = null,
}: Readonly<RoundsSectionProps>) {
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
  const [fillingRoundId, setFillingRoundId] = useState<string | null>(null);
  const router = useRouter();
  const [aiMessage, setAiMessage] = useState<AiFillMessage | null>(null);

  // One round's questions open at a time: opening another closes the last.
  const [openQuestionsRoundId, setOpenQuestionsRoundId] = useState<string | null>(null);
  // "With AI" first asks what AI should know; writing starts from the dialog.
  const [askingRound, setAskingRound] = useState<PlannedRound | null>(null);
  const fillWithAi = async (round: PlannedRound, notes: string) => {
    setAskingRound(null);
    setFillingRoundId(round.id);
    setAiMessage(null);
    const result = await fillRoundWithProgress(nightId, round.id, "", notes);
    setFillingRoundId(null);
    // Show the new questions straight away, and open the review on them.
    router.refresh();
    if (!result.error) requestReview(round.id);
    if (result.error) {
      setAiMessage({ roundId: round.id, text: result.error, isError: true });
    } else {
      // Open the round AI just filled, so its new questions are right there to check.
      setOpenQuestionsRoundId(round.id);
      setAiMessage({
        roundId: round.id,
        text: `AI added ${plural(result.added ?? 0, "question")} to this round. Check them in the review window: each needs your approval before the night can go live.`,
        isError: false,
      });
    }
  };
  const targetFor = (
    round: PlannedRound,
    existing?: EditorTarget["existing"],
  ): EditorTarget => ({
    nightId,
    roundId: round.id,
    roundNumber: rounds.findIndex((entry) => entry.id === round.id) + 1,
    topic: round.topic,
    plannedCount: round.plannedCount,
    questionCount: round.questions.length,
    existing,
    aiNote,
  });

  return (
    <>
      {rounds.length > 0 && (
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
              aiNote={aiNote}
              otherTopics={rounds.filter((other) => other.id !== round.id).map((other) => other.topic)}
              isQuestionsOpen={openQuestionsRoundId === round.id}
              onQuestionsOpenChange={(isOpen) => setOpenQuestionsRoundId(isOpen ? round.id : null)}
              onFillWithAi={() => setAskingRound(round)}
              onAddQuestion={() => setEditorTarget(targetFor(round))}
              onEditQuestion={({ id, question }) =>
                setEditorTarget(targetFor(round, { id, question }))
              }
            />
          )}
        />
      )}
      <FillRoundDialog
        round={askingRound}
        onClose={() => setAskingRound(null)}
        onWrite={(notes) => askingRound && void fillWithAi(askingRound, notes)}
      />
      <QuestionEditor
        target={editorTarget}
        onClose={() => setEditorTarget(null)}
      />
    </>
  );
}
