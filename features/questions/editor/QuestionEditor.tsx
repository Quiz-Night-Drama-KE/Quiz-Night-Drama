"use client";

import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialogs/dialog";
import type { QuestionKind } from "@/lib/questions/kinds";
import { EditorForm } from "./EditorForm";
import type { EditorTarget } from "./editorTarget";

export type { EditorTarget } from "./editorTarget";

type QuestionEditorProps = { target: EditorTarget | null; onClose: () => void };

/** The question editor drawer. Open it by passing a target; close by setting it to null. */
export function QuestionEditor({ target, onClose }: Readonly<QuestionEditorProps>) {
  // New questions start with the kind the host used last.
  const [lastKind, setLastKind] = useState<QuestionKind>("button");
  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {target && (
          <EditorForm key={`${target.roundId}:${target.existing?.id ?? "new"}`} target={target} lastKind={lastKind} onTypeChosen={setLastKind} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}
