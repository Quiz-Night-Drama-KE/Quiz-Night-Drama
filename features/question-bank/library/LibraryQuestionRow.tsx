"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArchiveIcon, CircleCheckIcon, EllipsisIcon, InfoIcon, PencilIcon, RestoreIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Chip } from "@/components/ui/feedback/badge";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { archiveLibraryQuestion, deleteArchivedQuestions, deleteLibraryQuestion, keepLibraryQuestion, restoreLibraryQuestion } from "../libraryData/libraryActions";
import { OutOfDateChip, QuestionDetailsDialog, QuestionMeta } from "./LibraryQuestionParts";
import type { LibraryItem } from "../types";

type Props = {
  item: LibraryItem;
  number: number;
  isSelected: boolean;
  onSelectedChange: (isSelected: boolean) => void;
  onEdit: () => void;
};

const MENU_LABEL_LENGTH = 40;

/** The first few words of a question, for naming its menu. */
function questionStart(text: string): string {
  return text.length > MENU_LABEL_LENGTH ? `${text.slice(0, MENU_LABEL_LENGTH).trimEnd()}…` : text;
}

/**
 * One past question as a compact row: a checkbox to select it, its number and text, then a quiet line with its type,
 * topic and answer. Details, Edit, Mark as up to date, Archive, Restore and Delete (permanently, once archived) live in the row's menu.
 */
export function LibraryQuestionRow({ item, number, isSelected, onSelectedChange, onEdit }: Readonly<Props>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState<"archive" | "delete" | "details" | null>(null);
  const [problem, setProblem] = useState("");
  const [isWorking, startWork] = useTransition();
  const isArchived = !!item.archivedAt;

  /** Focus returns to the menu button first, so closing a dialog doesn't land on an item that has gone. */
  const ask = (which: "archive" | "delete" | "details") => () => {
    triggerRef.current?.focus();
    setConfirming(which);
  };
  const run = (action: () => Promise<{ error?: string }>) =>
    startWork(async () => {
      const result = await action();
      if (result.error) return setProblem(result.error);
      setProblem("");
      router.refresh();
    });
  return (
    <li className="grid gap-2 px-3 py-3 min-[860px]:px-4">
      <div className="flex items-start gap-2">
        <Checkbox checked={isSelected} onCheckedChange={onSelectedChange} aria-label={`Select “${questionStart(item.text)}”`} className="mt-0.5" />
        <span className="w-6 shrink-0 pt-px text-right text-sm font-medium text-ink-600 tabular-nums">{number}.</span>
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="line-clamp-2 font-semibold break-words">{item.text}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
            {isArchived && (
              <Chip>
                <ArchiveIcon aria-hidden />
                Archived
              </Chip>
            )}
            {item.outOfDate && !isArchived && <OutOfDateChip reason={item.outOfDate} />}
            <QuestionMeta item={item} />
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button ref={triggerRef} variant="ghost" size="icon-sm" aria-label={`Actions for “${questionStart(item.text)}”`} disabled={isWorking} />}>
            <EllipsisIcon aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            <DropdownMenuItem onClick={ask("details")}>
              <InfoIcon aria-hidden />
              Details
            </DropdownMenuItem>
            {isArchived ? (
              <DropdownMenuItem onClick={() => run(() => restoreLibraryQuestion(item.id))}>
                <RestoreIcon aria-hidden />
                Restore
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem onClick={onEdit}>
                  <PencilIcon aria-hidden />
                  Edit
                </DropdownMenuItem>
                {item.outOfDate && (
                  <DropdownMenuItem onClick={() => run(() => keepLibraryQuestion(item.id))}>
                    <CircleCheckIcon aria-hidden />
                    Mark as up to date
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem variant="destructive" onClick={ask("archive")}>
                  <ArchiveIcon aria-hidden />
                  Archive
                </DropdownMenuItem>
              </>
            )}
            {(item.canDelete || isArchived) && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={ask("delete")}>
                  <Trash2Icon aria-hidden />
                  {isArchived ? "Delete permanently" : "Delete"}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <FormMessage>{problem}</FormMessage>
      <QuestionDetailsDialog item={item} open={confirming === "details"} onOpenChange={(open) => !open && setConfirming(null)} />
      <ConfirmDialog
        open={confirming === "archive"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title="Archive this question?"
        description={`“${item.text}” won’t be offered when you pick questions for new nights. The past quiz it was asked in (${item.fromTitle || "untitled"}) and its history are kept, and you can restore it any time from “Show archived”.`}
        confirmLabel="Archive question"
        onConfirm={async () => {
          const result = await archiveLibraryQuestion(item.id);
          if (!result.error) router.refresh();
          return result;
        }}
      />
      <ConfirmDialog
        open={confirming === "delete"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={isArchived ? "Delete this question permanently?" : "Delete this question?"}
        description={
          isArchived
            ? `“${item.text}” is removed from every past night (${item.fromTitle || "untitled"} included), with the teams’ answers and results, and it may be asked again at venues that have heard it. You can’t undo this.`
            : `“${item.text}” was never part of a played or imported quiz, so deleting it loses no history. You can’t undo this.`
        }
        confirmLabel={isArchived ? "Delete permanently" : "Delete question"}
        onConfirm={async () => {
          const result = isArchived ? await deleteArchivedQuestions([item.id]) : await deleteLibraryQuestion(item.id);
          if (!result.error) router.refresh();
          return result;
        }}
      />
    </li>
  );
}
