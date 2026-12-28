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

type ImportDialogProps = {
  renderTrigger?: (open: () => void) => React.ReactNode;
  variant?: React.ComponentProps<typeof Button>["variant"];
};

export function ImportDialog({ renderTrigger, variant }: Readonly<ImportDialogProps> = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [upload, setUpload] = useState<Upload>({ state: "idle" });
  const [review, setReview] = useState<Review | null>(null);
  const [freshReview, setFreshReview] = useState<Review | null>(null);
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
