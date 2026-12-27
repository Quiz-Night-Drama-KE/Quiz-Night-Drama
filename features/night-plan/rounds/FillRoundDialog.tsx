"use client";

import { SparklesIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialogs/dialog";
import { TextareaField } from "@/components/ui/fields/form-fields";
import { plural } from "@/lib/format/plural";
import type { PlannedRound } from "../queries";

type FillRoundDialogProps = {
  /** The round to write questions for; null when closed. */
  round: PlannedRound | null;
  onClose: () => void;
  /** Starts writing with what the host told AI. */
  onWrite: (notes: string) => void;
};

/**
 * Asked when the host writes a round's questions with AI: anything AI should know, starting from the notes
 * saved last time. Writing saves them on the round, so later fills and the editor's AI help use them too.
 */
export function FillRoundDialog({ round, onClose, onWrite }: Readonly<FillRoundDialogProps>) {
  const needed = round ? Math.max(0, round.plannedCount - round.questions.length) : 0;
  return (
    <Dialog open={!!round} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="min-[860px]:w-[min(520px,calc(100vw-1.5rem))]">
        <DialogTitle>Write questions with AI</DialogTitle>
        <DialogDescription className="-mt-2 text-ink-600">
          {round && `AI will write ${plural(needed, "question")} for ${round.topic}. You check each one before the night can go live.`}
        </DialogDescription>
        {/* Said only here, where it matters: AI writes every type but music. */}
        <p className="-mt-1 text-sm text-ink-600">AI doesn’t write music questions. Add those yourself with Create myself.</p>
        {round && (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              onWrite(String(new FormData(event.currentTarget).get("ai_notes") ?? ""));
            }}
          >
            <TextareaField
              id="fill-round-notes"
              name="ai_notes"
              label="Anything AI should know?"
              hint="Optional. Saved for this round, so AI remembers it next time."
              placeholder="e.g. “focus on 2000s Genge” or “no politics after 2013”"
              maxLength={500}
              defaultValue={round.aiNotes}
            />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
              <Button type="submit">
                <SparklesIcon aria-hidden />
                Write {plural(needed, "question")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
