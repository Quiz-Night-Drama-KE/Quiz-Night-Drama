"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { TextField } from "@/components/ui/fields/form-fields";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { Checkin } from "@/lib/live/checkins";
import { saveRoundCheckin } from "./checkinActions";

type EditCheckinDialogProps = {
  nightId: string;
  roundId: string;
  roundNumber: number;
  /** What's planned now: the round's own check-in or the built-in one. */
  checkin: Checkin;
  isCustom: boolean;
  open: boolean;
  onClose: () => void;
};

/** Write the check-in after a round: a question and 4 answers. Teams pick one; it isn't scored. */
export function EditCheckinDialog({ nightId, roundId, roundNumber, checkin, isCustom, open, onClose }: Readonly<EditCheckinDialogProps>) {
  const router = useRouter();
  const [question, setQuestion] = useState(checkin.question);
  const [answers, setAnswers] = useState<string[]>([...checkin.answers]);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const save = (next: Checkin | null) =>
    startTransition(async () => {
      const result = await saveRoundCheckin(nightId, roundId, next);
      if (result.error) return setError(result.error);
      router.refresh();
      onClose();
    });

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="min-[860px]:w-[min(520px,calc(100vw-1.5rem))]">
        <DialogTitle>Check-in after round {roundNumber}</DialogTitle>
        <DialogDescription className="-mt-2 text-ink-600">Teams pick one answer on their phones while you mark. Not scored.</DialogDescription>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            save({ question, answers: answers as Checkin["answers"] });
          }}
        >
          <TextField id={`checkin-question-${roundId}`} label="Question" value={question} maxLength={200} required onChange={(event) => setQuestion(event.target.value)} />
          {answers.map((answer, index) => (
            <TextField
              // Four fixed slots, never reordered.
              key={index}
              id={`checkin-answer-${roundId}-${index}`}
              label={`Answer ${index + 1}`}
              value={answer}
              maxLength={80}
              required
              onChange={(event) => setAnswers((current) => current.map((entry, at) => (at === index ? event.target.value : entry)))}
            />
          ))}
          <FormMessage>{error}</FormMessage>
          <DialogFooter className="sm:justify-between">
            {isCustom ? (
              <Button type="button" variant="ghost" disabled={isPending} onClick={() => save(null)}>
                Use the built-in one
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving…" : "Save check-in"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
