"use client";

import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArchiveIcon, CircleCheckIcon, EllipsisIcon, InfoIcon, PencilIcon, RestoreIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { Chip } from "@/components/ui/feedback/badge";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/popovers/dropdown-menu";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { deleteLibraryQuestion } from "../libraryData/deleteActions";
import { keepLibraryQuestion, restoreLibraryQuestion } from "../libraryData/libraryActions";
import { isDeleteBlocked, QuestionNightsNotice, useQuestionNights } from "./QuestionNightsNotice";
import { OutOfDateChip, QuestionDetailsDialog, QuestionMeta } from "./LibraryQuestionParts";
import type { LibraryItem } from "../types";

type Props = {
  item: LibraryItem;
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
 * One past question as a compact row: a checkbox to select it, its text, then a quiet line with its type,
 * topic and answer. Details, Edit, Mark as up to date, Restore (for questions archived before) and Delete live in the row's menu.
 */
export function LibraryQuestionRow({ item, isSelected, onSelectedChange, onEdit }: Readonly<Props>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState<"delete" | "details" | null>(null);
  const usingNights = useQuestionNights([item.id], confirming === "delete");
  const [problem, setProblem] = useState("");
  const [isWorking, startWork] = useTransition();
  const isArchived = !!item.archivedAt;

  /** Focus returns to the menu button first, so closing a dialog doesn't land on an item that has gone. */
  const ask = (which: "delete" | "details") => () => {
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
    // A thin amber edge marks a question that may be out of date, so it's easy to spot while scrolling.
    <li className={cn("grid gap-2 border-l-4 px-3 py-3 min-[860px]:px-4", item.outOfDate && !isArchived ? "border-l-warning" : "border-l-transparent")}>
      <div className="flex items-start gap-2">
        <Checkbox checked={isSelected} onCheckedChange={onSelectedChange} aria-label={`Select “${questionStart(item.text)}”`} className="mt-0.5" />
        <div className="grid min-w-0 flex-1 gap-1">
          {/* The question opens Edit (or Details, once archived): one tap instead of two. */}
          <button
            type="button"
            onClick={isArchived ? ask("details") : onEdit}
            className="line-clamp-2 cursor-pointer rounded-sm text-start font-semibold wrap-break-word underline-offset-3 hover:underline focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)"
          >
            {item.text}
          </button>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
            {/* Chips go last, so answer, topic and play record line up from row to row. */}
            <QuestionMeta item={item} />
            {isArchived && (
              <Chip>
                <ArchiveIcon aria-hidden />
                Archived
              </Chip>
            )}
            {item.outOfDate && !isArchived && <OutOfDateChip reason={item.outOfDate} />}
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
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={ask("delete")}>
              <Trash2Icon aria-hidden />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <FormMessage>{problem}</FormMessage>
      <QuestionDetailsDialog item={item} open={confirming === "details"} onOpenChange={(open) => !open && setConfirming(null)} />
      <ConfirmDialog
        open={confirming === "delete"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title="Delete this question?"
        description="It’s deleted for good, with every copy on a planned night. You can’t undo this."
        extra={confirming === "delete" ? <QuestionNightsNotice nights={usingNights} count={1} /> : undefined}
        confirmDisabled={isDeleteBlocked(usingNights)}
        confirmLabel="Delete question"
        onConfirm={async () => {
          const result = await deleteLibraryQuestion(item.id);
          if (!result.error) router.refresh();
          return result;
        }}
      />
    </li>
  );
}
