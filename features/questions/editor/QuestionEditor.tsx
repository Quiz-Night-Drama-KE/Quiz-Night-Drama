"use client";

import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialogs/dialog";
import type { QuestionKind } from "@/lib/questions/kinds";
import { EditorForm } from "./EditorForm";
import type { EditorTarget } from "./editorTarget";

export type { EditorTarget } from "./editorTarget";

type QuestionEditorProps = { target: EditorTarget | null; onClose: () => void };

export function QuestionEditor({ target, onClose }: Readonly<QuestionEditorProps>) {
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
