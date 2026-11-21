"use client";

import { useState, useTransition } from "react";
import { XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TextareaField } from "@/components/ui/form-fields";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { UnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import { REJECTION_REASON_KEYS, REJECTION_REASONS, type RejectionReason } from "@/lib/ai/rejections";
import { rejectQuestion } from "./questionActions";

type RejectDialogProps = { nightId: string; questionId: string; questionText: string; topic: string };

/** Rejects a question, asking why so AI writes better questions on this topic next time. */
export function RejectDialog({ nightId, questionId, questionText, topic }: Readonly<RejectDialogProps>) {
  const [isOpen, setIsOpen] = useState(false);
  const [reasons, setReasons] = useState<RejectionReason[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const reject = () =>
    startTransition(async () => {
      const result = await rejectQuestion(nightId, questionId, reasons, note);
      if (result.error) setError(result.error);
      else setIsOpen(false);
    });

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          setReasons([]);
          setNote("");
          setError("");
        }
      }}
    >
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <XIcon aria-hidden />
        Reject
      </DialogTrigger>
      <DialogContent className="min-[860px]:w-[min(560px,calc(100vw-1.5rem))]">
        <UnsavedChanges isDirty={reasons.length > 0 || note.trim() !== ""} />
        <div className="grid gap-1">
          <DialogTitle>Reject this question?</DialogTitle>
          <DialogDescription>“{questionText}” will be removed from this night.</DialogDescription>
        </div>
        <div className="grid gap-2">
          <p id={`reject-reasons-${questionId}`} className="font-bold">
            Why? <span className="font-normal text-ink-600">Optional. AI uses your reasons next time it writes {topic || "questions"}.</span>
          </p>
          <ToggleGroup
            multiple
            aria-labelledby={`reject-reasons-${questionId}`}
            value={reasons}
            onValueChange={(values: string[]) => setReasons(values as RejectionReason[])}
            className="flex-wrap gap-1.5"
          >
            {REJECTION_REASON_KEYS.map((reason) => (
              <ToggleGroupItem
                key={reason}
                value={reason}
                size="sm"
                className="min-h-8 rounded-pill border-[1.5px] border-ink-200 bg-white px-3 text-ink-900 hover:bg-white hover:text-ink-900 data-pressed:border-indigo-700 data-pressed:bg-indigo-50 data-pressed:text-indigo-700"
              >
                {REJECTION_REASONS[reason]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <TextareaField
          id={`reject-note-${questionId}`}
          label={
            <span className="font-bold">
              Anything else? <span className="font-normal text-ink-600">Optional</span>
            </span>
          }
          value={note}
          maxLength={300}
          onChange={(event) => setNote(event.target.value)}
          placeholder="e.g. “Nobody here knows 1970s politics”"
        />
        <FormMessage>{error}</FormMessage>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button variant="destructive-solid" disabled={isPending} onClick={reject}>
            {isPending ? "Rejecting…" : "Reject question"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
