"use client";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialogs/dialog";
import type { PlannedRound } from "../queries";
import { AddRoundForm } from "./AddRoundForm";
import { plural } from "@/lib/format/plural";

type EditRoundDialogProps = {
  nightId: string;
  round: PlannedRound;
  roundNumber: number;
  usedTopics: string[];
  /** Null when closed; "count" opens on the number of questions, to make room for more. */
  openOn: "all" | "count" | null;
  onClose: () => void;
};

/** Change a round's topic, size or AI notes, with the same form as adding one. */
export function EditRoundDialog({ nightId, round, roundNumber, usedTopics, openOn, onClose }: Readonly<EditRoundDialogProps>) {
  const have = round.questions.length;
  return (
    <Dialog open={!!openOn} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="min-[860px]:w-[min(560px,calc(100vw-1.5rem))]">
        <DialogTitle>Edit round {roundNumber}</DialogTitle>
        <DialogDescription className="-mt-2 text-ink-600">
          {openOn === "count"
            ? `It has all ${have} of its questions. Raise the number to add more.`
            : `It has ${plural(have, "question")} so far.`}
        </DialogDescription>
        {openOn && (
          <AddRoundForm
            nightId={nightId}
            topics={[round.topic]}
            usedTopics={usedTopics}
            editing={{ roundId: round.id, topic: round.topic, plannedCount: round.plannedCount, aiNotes: round.aiNotes ?? "", focusCount: openOn === "count" }}
            onSaved={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
