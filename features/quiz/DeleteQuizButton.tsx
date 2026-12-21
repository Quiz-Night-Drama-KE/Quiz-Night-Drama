"use client";

import { Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { deletePastQuiz } from "./actions";

export function DeleteQuizButton({ nightId, title, questionCount }: Readonly<{ nightId: string; title: string; questionCount: number }>) {
  return (
    <ConfirmDialog
      trigger={
        <Button variant="destructive">
          <Trash2Icon aria-hidden />
          Delete quiz
        </Button>
      }
      title={`Delete “${title}”?`}
      description={`This removes the quiz and its ${questionCount} question${questionCount === 1 ? "" : "s"}. You can’t undo this.`}
      confirmLabel="Delete quiz"
      onConfirm={() => deletePastQuiz(nightId)}
    />
  );
}
