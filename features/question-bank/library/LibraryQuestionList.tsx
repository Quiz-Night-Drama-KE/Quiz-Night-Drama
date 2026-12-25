"use client";

import { useRouter } from "next/navigation";
import { CircleCheckIcon, SparklesIcon, Trash2Icon, XIcon } from "@/components/icons";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ListPanel, ListPanelHeader, SelectAll } from "@/components/ui/layout/list-panel";
import { ConfirmDialog } from "@/components/ui/dialogs/confirm-dialog";
import { FormMessage } from "@/features/auth/form/FormMessage";
import type { BankFilters } from "@/lib/bank/filters";
import { deleteLibraryQuestions } from "../libraryData/deleteActions";
import { keepLibraryQuestions, restoreLibraryQuestions, selectAllLibraryQuestions } from "../libraryData/libraryActions";
import { recheckLibraryQuestions } from "../tagging/recheckActions";
import { LibraryQuestionEditor } from "./LibraryQuestionEditor";
import { isDeleteBlocked, QuestionNightsNotice, useQuestionNights } from "./QuestionNightsNotice";
import { LibraryQuestionRow } from "./LibraryQuestionRow";
import type { LibraryItem } from "../types";
import { plural } from "@/lib/format/plural";

type Props = {
  items: LibraryItem[];
  topics: string[];
  /** Every question matching the filters, across pages: what "Select all" offers. */
  total?: number;
  filters?: BankFilters;
};


type BulkBarProps = { ids: string[]; isArchivedView: boolean; onClear: () => void; onNotice: (notice: string) => void };

/**
 * What can be done to the selected questions: Mark as up to date, Check with AI (asks again whether
 * the answers may have changed), Restore (archived ones), and Delete for good after one confirmation. Then Clear.
 */
function BulkActions({ ids, isArchivedView, onClear, onNotice }: Readonly<BulkBarProps>) {
  const router = useRouter();
  const [isConfirmingDelete, setConfirmingDelete] = useState(false);
  const usingNights = useQuestionNights(ids, isConfirmingDelete);
  const [problem, setProblem] = useState("");
  const [working, setWorking] = useState<"keep" | "check" | "restore" | null>(null);
  const [, startWork] = useTransition();
  const count = plural(ids.length, "question");
  const done = (result: { error?: string }) => {
    if (!result.error) {
      onClear();
      router.refresh();
    }
    return result;
  };

  /** Runs one bulk action; on success, `describe` can say what happened before the selection clears. */
  const run = <Result extends object>(which: "keep" | "check" | "restore", action: () => Promise<Result | { error: string }>, describe?: (result: Result) => string) =>
    startWork(async () => {
      setWorking(which);
      onNotice("");
      const result = await action();
      setWorking(null);
      if ("error" in result && typeof result.error === "string") return setProblem(result.error);
      setProblem("");
      if (describe) onNotice(describe(result as Result));
      done({});
    });

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {isArchivedView ? (
          <Button size="sm" variant="outline" disabled={!!working} onClick={() => run("restore", () => restoreLibraryQuestions(ids))}>
            Restore
          </Button>
        ) : (
          <>
            <Button size="sm" variant="outline" disabled={!!working} onClick={() => run("keep", () => keepLibraryQuestions(ids))}>
              <CircleCheckIcon aria-hidden />
              {working === "keep" ? "Marking…" : "Mark as up to date"}
            </Button>
            <Button size="sm" variant="outline" disabled={!!working} onClick={() => run("check", () => recheckLibraryQuestions(ids), checkedSummary)}>
              <SparklesIcon aria-hidden />
              {working === "check" ? "Checking…" : "Check with AI"}
            </Button>
          </>
        )}
        <Button size="sm" variant="outline" className="text-danger" disabled={!!working} onClick={() => setConfirmingDelete(true)}>
          <Trash2Icon aria-hidden />
          Delete
        </Button>
        <Button size="sm" variant="ghost" onClick={onClear}>
          <XIcon aria-hidden />
          Clear
        </Button>
      </div>
      {problem && <FormMessage>{problem}</FormMessage>}
      <ConfirmDialog
        open={isConfirmingDelete}
        onOpenChange={setConfirmingDelete}
        title={`Delete ${count}?`}
        description={`${ids.length === 1 ? "It’s" : "They’re"} deleted for good, with every copy on a planned night. You can’t undo this.`}
        extra={isConfirmingDelete ? <QuestionNightsNotice nights={usingNights} count={ids.length} /> : undefined}
        confirmDisabled={isDeleteBlocked(usingNights)}
        confirmLabel={`Delete ${count}`}
        onConfirm={async () => done(await deleteLibraryQuestions(ids))}
      />
    </>
  );
}

/** What "Check with AI" found, in a sentence. */
export function checkedSummary(result: { checked: number; flagged: number; leftOver: number }): string {
  const found = result.flagged ? `${result.flagged} may be out of date` : "all look up to date";
  const more = result.leftOver ? ` Select the other ${result.leftOver} and check again.` : "";
  return `Checked ${plural(result.checked, "question")}: ${found}.${more}`;
}

/** This page of past questions, each editable in a dialog and selectable, page by page or all at once, for bulk actions. */
export function LibraryQuestionList({ items, topics, total = items.length, filters = {} }: Readonly<Props>) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  // Set by "Select all N questions": every match across pages, not just this one.
  const [allIds, setAllIds] = useState<string[] | null>(null);
  const [selectAllProblem, setSelectAllProblem] = useState("");
  const [notice, setNotice] = useState("");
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
      <ListPanel
        label="Your questions"
        header={
          <ListPanelHeader>
            <SelectAll
              ariaLabel="Select all on this page"
              text={allIds ? `All ${plural(allIds.length, "question")} selected` : selected.length ? `${selected.length} selected` : "Select all on this page"}
              checked={areAllSelected}
              indeterminate={!!selected.length && !areAllSelected}
              onCheckedChange={selectAll}
              extra={
                canSelectMore && (
                  <Button variant="link" size="sm" disabled={isSelectingAll} onClick={selectEveryMatch}>
                    {isSelectingAll ? "Selecting…" : `Select all ${plural(total, "question")}`}
                  </Button>
                )
              }
            />
            {!!bulkIds.length && <BulkActions ids={bulkIds} isArchivedView={!!filters.archived} onClear={clear} onNotice={setNotice} />}
          </ListPanelHeader>
        }
        notice={
          <>
            <p role="status" className="border-b border-ink-200 px-3 py-2 text-sm text-ink-700 empty:hidden min-[860px]:px-4">
              {notice}
            </p>
            {selectAllProblem && (
              <div className="border-b border-ink-200 px-3 py-2 min-[860px]:px-4">
                <FormMessage>{selectAllProblem}</FormMessage>
              </div>
            )}
          </>
        }
      >
        {items.map((item) => (
          <LibraryQuestionRow
            key={item.id}
            item={item}
            isSelected={allIds ? allIds.includes(item.id) : selectedIds.has(item.id)}
            onSelectedChange={(isSelected) => toggle(item.id, isSelected)}
            onEdit={() => setEditingId(item.id)}
          />
        ))}
      </ListPanel>
      <LibraryQuestionEditor item={editing} topics={topics} onClose={() => setEditingId(null)} />
    </>
  );
}
