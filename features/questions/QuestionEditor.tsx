"use client";

import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { QuestionType } from "@/lib/questions/types";
import { EditorForm } from "./EditorForm";
import type { EditorTarget } from "./editorTarget";

export type { EditorTarget } from "./editorTarget";

type QuestionEditorProps = { target: EditorTarget | null; onClose: () => void };

/** The question editor drawer. Open it by passing a target; close by setting it to null. */
export function QuestionEditor({ target, onClose }: Readonly<QuestionEditorProps>) {
  // New questions start with the type the host used last.
  const [lastType, setLastType] = useState<QuestionType>("button");
  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {target && (
          <EditorForm key={`${target.roundId}:${target.existing?.id ?? "new"}`} target={target} lastType={lastType} onTypeChosen={setLastType} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}
