"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArchiveIcon, EllipsisIcon, PencilIcon, RestoreIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormMessage } from "@/features/auth/FormMessage";
import { QUESTION_TYPE_INFO } from "@/features/questions/questionTypes";
import { archiveLibraryQuestion, deleteLibraryQuestion, restoreLibraryQuestion } from "./libraryActions";
import { ResolveFlag } from "./LibraryQuestionParts";
import type { LibraryItem } from "./types";

type Props = { item: LibraryItem; number: number; onEdit: () => void };

const MENU_LABEL_LENGTH = 40;

/** The first few words of a question, for naming its menu. */
function questionStart(text: string): string {
  return text.length > MENU_LABEL_LENGTH ? `${text.slice(0, MENU_LABEL_LENGTH).trimEnd()}…` : text;
}

/**
 * One past question as a compact row: its number and text, then a quiet line with its type, topic and answer.
 * Edit, Archive, Restore and Delete live in the row's menu.
 */
export function LibraryQuestionRow({ item, number, onEdit }: Readonly<Props>) {
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState<"archive" | "delete" | null>(null);
  const [problem, setProblem] = useState("");
  const [isRestoring, startRestore] = useTransition();
  const isArchived = !!item.archivedAt;
  const { icon: TypeIcon, label: typeLabel } = QUESTION_TYPE_INFO[item.type];

  /** Focus returns to the menu button first, so closing a dialog doesn't land on an item that has gone. */
  const ask = (which: "archive" | "delete") => () => {
    triggerRef.current?.focus();
    setConfirming(which);
  };
  const restore = () =>
    startRestore(async () => {
      const result = await restoreLibraryQuestion(item.id);
      if (result.error) return setProblem(result.error);
      setProblem("");
      router.refresh();
    });

  return (
    <li className="grid gap-2 px-3 py-3 min-[860px]:px-4">
      <div className="flex items-start gap-2.5">
        <span className="w-7 shrink-0 pt-px text-right text-sm font-medium text-ink-600 tabular-nums">{number}.</span>
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="line-clamp-2 font-semibold break-words">{item.text}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
            {isArchived && (
              <Chip>
                <ArchiveIcon aria-hidden />
                Archived
              </Chip>
            )}
            {item.outOfDate && !isArchived && <Chip variant="warning">May be out of date</Chip>}
            <span className="inline-flex items-center gap-1">
              <TypeIcon aria-hidden className="size-4" />
              {typeLabel}
            </span>
            <span>{item.topic ?? "No topic"}</span>
            <span className="min-w-0 truncate">Answer: {item.answer}</span>
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button ref={triggerRef} variant="ghost" size="icon-sm" aria-label={`Actions for “${questionStart(item.text)}”`} disabled={isRestoring} />}>
            <EllipsisIcon aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            {isArchived ? (
              <DropdownMenuItem onClick={restore}>
                <RestoreIcon aria-hidden />
                Restore
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem onClick={onEdit}>
                  <PencilIcon aria-hidden />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={ask("archive")}>
                  <ArchiveIcon aria-hidden />
                  Archive
                </DropdownMenuItem>
              </>
            )}
            {item.canDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={ask("delete")}>
                  <Trash2Icon aria-hidden />
                  Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <FormMessage>{problem}</FormMessage>
      {item.outOfDate && !isArchived && <ResolveFlag item={item} onEdit={onEdit} />}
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
        title="Delete this question?"
        description={`“${item.text}” was never part of a played or imported quiz, so deleting it loses no history. You can’t undo this.`}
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
