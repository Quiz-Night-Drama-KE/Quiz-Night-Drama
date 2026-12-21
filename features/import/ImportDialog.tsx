"use client";

import { UploadIcon } from "@/components/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialogs/dialog";
import { UnsavedChanges } from "@/components/ui/unsaved-changes";
import { valuesDiffer } from "@/lib/forms/dirtiness";
import { fileProblem } from "@/lib/import/spreadsheet";
import { listLibraryQuestionTexts } from "./importQuiz";
import { parseFile } from "./upload/parseFile";
import { type Review, reviewChoices, startReview, type Upload } from "./review";
import { ReviewStep } from "./reviewStep/ReviewStep";
import { UploadStep } from "./upload/UploadStep";

/** Import past quizzes: upload a spreadsheet, approve what needs a look, and it becomes a past quiz. */
type ImportDialogProps = {
  /** Replaces the default button, e.g. with a card; call `open` to start an import. */
  renderTrigger?: (open: () => void) => React.ReactNode;
  variant?: React.ComponentProps<typeof Button>["variant"];
};

export function ImportDialog({ renderTrigger, variant }: Readonly<ImportDialogProps> = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [upload, setUpload] = useState<Upload>({ state: "idle" });
  const [review, setReview] = useState<Review | null>(null);
  // The review as the file was first read, so undoing every choice counts as nothing to lose.
  const [freshReview, setFreshReview] = useState<Review | null>(null);
  // Once imported nothing is left to lose, so closing the summary never asks about discarding.
  const [isImported, setIsImported] = useState(false);
  const hasReviewWork = !isImported && !!review && !!freshReview && valuesDiffer(reviewChoices(review), reviewChoices(freshReview));

  const restart = () => {
    setUpload({ state: "idle" });
    setReview(null);
    setFreshReview(null);
    setIsImported(false);
  };

  const readFile = async (file: File) => {
    const problem = fileProblem(file);
    if (problem) return setUpload({ state: "error", message: problem });
    setUpload({ state: "reading", fileName: file.name });
    try {
      const [sheets, library] = await Promise.all([parseFile(file), listLibraryQuestionTexts()]);
      const started = startReview(file.name, sheets, 0, library);
      setReview(started);
      setFreshReview(started);
    } catch (error) {
      setUpload({ state: "error", message: error instanceof Error ? error.message : "That file couldn’t be read." });
    }
  };

  const open = () => {
    restart();
    setIsOpen(true);
  };

  return (
    <>
      {renderTrigger ? (
        renderTrigger(open)
      ) : (
        <Button variant={variant} onClick={open}>
          <UploadIcon aria-hidden />
          Import past quizzes
        </Button>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <UnsavedChanges isDirty={hasReviewWork} />
          {review ? (
            <ReviewStep
              review={review}
              setReview={(update) => setReview((current) => (current ? update(current) : current))}
              onRestart={restart}
              onImported={() => setIsImported(true)}
              onClose={() => setIsOpen(false)}
            />
          ) : (
            <UploadStep upload={upload} onFile={readFile} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
