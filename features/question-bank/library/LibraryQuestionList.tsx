"use client";

import { useRouter } from "next/navigation";
import { XIcon } from "@/components/icons";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { BankFilters } from "@/lib/bank/filters";
import { archiveLibraryQuestions, deleteArchivedQuestions, restoreLibraryQuestions, selectAllLibraryQuestions } from "../libraryData/libraryActions";
import { LibraryQuestionEditor } from "./LibraryQuestionEditor";
import { LibraryQuestionRow } from "./LibraryQuestionRow";
import type { LibraryItem } from "../types";

type Props = {
  items: LibraryItem[];
  topics: string[];
  /** The number of the first question, so numbering carries on across pages. */
  startNumber?: number;
  /** Every question matching the filters, across pages: what "Select all" offers. */
  total?: number;
  filters?: BankFilters;
};

const questionCount = (count: number) => `${count} question${count === 1 ? "" : "s"}`;

type BulkBarProps = { ids: string[]; isArchivedView: boolean; onClear: () => void };

/**
 * What can be done to the selected questions. Live ones: Archive (after one confirmation). Archived ones:
 * Restore, or Delete permanently (after a confirmation that says what goes with them). Then Clear.
 */
function BulkActions({ ids, isArchivedView, onClear }: Readonly<BulkBarProps>) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<"archive" | "delete" | null>(null);
  const [problem, setProblem] = useState("");
  const [isRestoring, startRestore] = useTransition();
  const count = questionCount(ids.length);
  const done = (result: { error?: string }) => {
    if (!result.error) {
      onClear();
      router.refresh();
    }
    return result;
  };

  const restore = () =>
    startRestore(async () => {
      const result = await restoreLibraryQuestions(ids);
      if (result.error) return setProblem(result.error);
      setProblem("");
      done(result);
    });

  return (
    <>
      <div className="flex items-center gap-2">
        {isArchivedView ? (
          <>
            <Button size="sm" variant="outline" disabled={isRestoring} onClick={restore}>
              Restore
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setConfirming("delete")}>
              Delete permanently
            </Button>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setConfirming("archive")}>
            Archive
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onClear}>
          <XIcon aria-hidden />
          Clear
        </Button>
      </div>
      {problem && <FormMessage>{problem}</FormMessage>}
      <ConfirmDialog
        open={confirming === "archive"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={`Archive ${count}?`}
        description={`${ids.length === 1 ? "It" : "They"} won’t be offered when you pick questions for new nights. Past quizzes and history are kept. You can restore ${ids.length === 1 ? "it" : "them"} from “Show archived”, or delete ${ids.length === 1 ? "it" : "them"} permanently there.`}
        confirmLabel={`Archive ${count}`}
        onConfirm={async () => done(await archiveLibraryQuestions(ids))}
      />
      <ConfirmDialog
        open={confirming === "delete"}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={`Delete ${count} permanently?`}
        description={`${ids.length === 1 ? "It is" : "They are"} removed from every past night, with the teams’ answers and results, and ${ids.length === 1 ? "it" : "they"} may be asked again at venues that have heard ${ids.length === 1 ? "it" : "them"}. You can’t undo this.`}
        confirmLabel={`Delete ${count}`}
        onConfirm={async () => done(await deleteArchivedQuestions(ids))}
      />
    </>
  );
}

/** This page of past questions, each editable in a dialog and selectable, page by page or all at once, for bulk actions. */
export function LibraryQuestionList({ items, topics, startNumber = 1, total = items.length, filters = {} }: Readonly<Props>) {
  const selectAllId = useId();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  // Set by "Select all N questions": every match across pages, not just this one.
  const [allIds, setAllIds] = useState<string[] | null>(null);
  const [selectAllProblem, setSelectAllProblem] = useState("");
  const [isSelectingAll, startSelectAll] = useTransition();
  const editing = items.find((item) => item.id === editingId) ?? null;
  // Only what is still on this page counts, so a page change or a refresh never leaves hidden selections.
  const selected = items.filter((item) => selectedIds.has(item.id));
  const areAllSelected = !!allIds || selected.length === items.length;
  const bulkIds = allIds ?? selected.map((item) => item.id);
  const canSelectMore = !allIds && areAllSelected && total > items.length;

  const clear = () => {
    setSelectedIds(new Set());
    setAllIds(null);
  };
  const toggle = (id: string, isSelected: boolean) => {
    setAllIds(null);
    setSelectedIds((current) => {
      const next = new Set(allIds ?? current);
      if (isSelected) next.add(id);
      else next.delete(id);
      return next;
    });
  };
  const selectAll = (isSelected: boolean) => (isSelected ? setSelectedIds(new Set(items.map((item) => item.id))) : clear());
  const selectEveryMatch = () =>
    startSelectAll(async () => {
      const result = await selectAllLibraryQuestions(filters);
      setSelectAllProblem(result.error ?? "");
      if (result.ids) setAllIds(result.ids);
    });

  return (
    <>
      <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-200 bg-ink-50 px-3 py-2 min-[860px]:px-4">
          <div className="flex items-center gap-2.5">
            <Checkbox id={selectAllId} aria-label="Select all on this page" checked={areAllSelected} indeterminate={!!selected.length && !areAllSelected} onCheckedChange={selectAll} />
            <label htmlFor={selectAllId} className="cursor-pointer text-sm font-medium" aria-live="polite">
              {allIds ? `All ${questionCount(allIds.length)} selected` : selected.length ? `${selected.length} selected` : "Select all on this page"}
            </label>
            {canSelectMore && (
              <Button variant="link" size="sm" disabled={isSelectingAll} onClick={selectEveryMatch}>
                {isSelectingAll ? "Selecting…" : `Select all ${questionCount(total)}`}
              </Button>
            )}
          </div>
          {!!bulkIds.length && <BulkActions ids={bulkIds} isArchivedView={!!filters.archived} onClear={clear} />}
        </div>
        {selectAllProblem && (
          <div className="border-b border-ink-200 px-3 py-2 min-[860px]:px-4">
            <FormMessage>{selectAllProblem}</FormMessage>
          </div>
        )}
        <ul aria-label="Your questions" className="divide-y divide-ink-100">
          {items.map((item, index) => (
            <LibraryQuestionRow
              key={item.id}
              item={item}
              number={startNumber + index}
              isSelected={allIds ? allIds.includes(item.id) : selectedIds.has(item.id)}
              onSelectedChange={(isSelected) => toggle(item.id, isSelected)}
              onEdit={() => setEditingId(item.id)}
            />
          ))}
        </ul>
      </div>
      <LibraryQuestionEditor item={editing} topics={topics} onClose={() => setEditingId(null)} />
    </>
  );
}
