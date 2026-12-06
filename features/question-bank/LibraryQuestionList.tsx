"use client";

import { useState } from "react";
import { LibraryQuestionEditor } from "./LibraryQuestionEditor";
import { LibraryQuestionRow } from "./LibraryQuestionRow";
import type { LibraryItem } from "./types";

type Props = {
  items: LibraryItem[];
  topics: string[];
  /** The number of the first question, so numbering carries on across pages. */
  startNumber?: number;
};

/** This page of past questions, each editable in a dialog. */
export function LibraryQuestionList({ items, topics, startNumber = 1 }: Readonly<Props>) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = items.find((item) => item.id === editingId) ?? null;
  return (
    <>
      <ul aria-label="Your questions" className="divide-y divide-ink-100 overflow-hidden rounded-md border border-ink-200 bg-white">
        {items.map((item, index) => (
          <LibraryQuestionRow key={item.id} item={item} number={startNumber + index} onEdit={() => setEditingId(item.id)} />
        ))}
      </ul>
      <LibraryQuestionEditor item={editing} topics={topics} onClose={() => setEditingId(null)} />
    </>
  );
}
