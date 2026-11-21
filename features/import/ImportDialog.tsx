"use client";

import { UploadIcon } from "@/components/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { fileProblem } from "@/lib/import/spreadsheet";
import { listLibraryQuestionTexts } from "./actions";
import { parseFile } from "./parseFile";
import { type Review, startReview, type Upload } from "./review";
import { ReviewStep } from "./ReviewStep";
import { UploadStep } from "./UploadStep";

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

  const restart = () => {
    setUpload({ state: "idle" });
    setReview(null);
  };

  const readFile = async (file: File) => {
    const problem = fileProblem(file);
    if (problem) return setUpload({ state: "error", message: problem });
    setUpload({ state: "reading", fileName: file.name });
    try {
      const [sheets, library] = await Promise.all([parseFile(file), listLibraryQuestionTexts()]);
      setReview(startReview(file.name, sheets, 0, library));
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
          {review ? (
            <ReviewStep
              review={review}
              setReview={(update) => setReview((current) => (current ? update(current) : current))}
              onRestart={restart}
              onImported={() => setIsOpen(false)}
            />
          ) : (
            <UploadStep upload={upload} onFile={readFile} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
