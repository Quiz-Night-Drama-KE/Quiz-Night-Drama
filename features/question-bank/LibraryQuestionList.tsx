"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormMessage } from "@/features/auth/FormMessage";
import { archiveLibraryQuestions, restoreLibraryQuestions } from "./libraryActions";
import { LibraryQuestionEditor } from "./LibraryQuestionEditor";
import { LibraryQuestionRow } from "./LibraryQuestionRow";
import type { LibraryItem } from "./types";

type Props = {
  items: LibraryItem[];
  topics: string[];
  /** The number of the first question, so numbering carries on across pages. */
  startNumber?: number;
};

type BulkBarProps = { selected: LibraryItem[]; onClear: () => void };

/** What can be done to the selected questions: Archive (after one confirmation), or Restore in the archived view, and Clear. */
function BulkActions({ selected, onClear }: Readonly<BulkBarProps>) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const [problem, setProblem] = useState("");
  const [isRestoring, startRestore] = useTransition();
  const ids = selected.map((item) => item.id);
  const isRestore = selected.every((item) => item.archivedAt);
  const count = `${selected.length} question${selected.length === 1 ? "" : "s"}`;

  const restore = () =>
    startRestore(async () => {
      const result = await restoreLibraryQuestions(ids);
      if (result.error) return setProblem(result.error);
      setProblem("");
      onClear();
      router.refresh();
    });

  return (
    <>
      <div className="flex items-center gap-2">
        {isRestore ? (
          <Button size="sm" variant="outline" disabled={isRestoring} onClick={restore}>
            Restore
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setIsConfirming(true)}>
            Archive
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onClear}>
          Clear
        </Button>
      </div>
      {problem && <FormMessage>{problem}</FormMessage>}
      <ConfirmDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title={`Archive ${count}?`}
        description={`These ${count} won’t be offered when you pick questions for new nights. The past quizzes they were asked in and their history are kept, and you can restore them any time from “Show archived”.`}
        confirmLabel={`Archive ${count}`}
        onConfirm={async () => {
          const result = await archiveLibraryQuestions(ids);
          if (!result.error) {
            onClear();
            router.refresh();
          }
          return result;
        }}
      />
    </>
  );
}

/** This page of past questions, each editable in a dialog and selectable for bulk Archive or Restore. */
export function LibraryQuestionList({ items, topics, startNumber = 1 }: Readonly<Props>) {
  const selectAllId = useId();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const editing = items.find((item) => item.id === editingId) ?? null;
  // Only what is still on this page counts, so a page change or a refresh never leaves hidden selections.
  const selected = items.filter((item) => selectedIds.has(item.id));
  const areAllSelected = selected.length === items.length;

  const toggle = (id: string, isSelected: boolean) =>
    setSelectedIds((current) => {
      const next = new Set(current);
      if (isSelected) next.add(id);
      else next.delete(id);
      return next;
    });
  const selectAll = (isSelected: boolean) => setSelectedIds(new Set(isSelected ? items.map((item) => item.id) : []));

  return (
    <>
      <div className="overflow-hidden rounded-md border border-ink-200 bg-white">
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-200 bg-ink-50 px-3 py-2 min-[860px]:px-4">
          <div className="flex items-center gap-2.5">
            <Checkbox id={selectAllId} aria-label="Select all on this page" checked={areAllSelected} indeterminate={!!selected.length && !areAllSelected} onCheckedChange={selectAll} />
            <label htmlFor={selectAllId} className="cursor-pointer text-sm font-medium" aria-live="polite">
              {selected.length ? `${selected.length} selected` : "Select all on this page"}
            </label>
          </div>
          {!!selected.length && <BulkActions selected={selected} onClear={() => setSelectedIds(new Set())} />}
        </div>
        <ul aria-label="Your questions" className="divide-y divide-ink-100">
          {items.map((item, index) => (
            <LibraryQuestionRow
              key={item.id}
              item={item}
              number={startNumber + index}
              isSelected={selectedIds.has(item.id)}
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
