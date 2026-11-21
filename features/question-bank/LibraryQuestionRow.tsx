"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArchiveIcon, PencilIcon, RestoreIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { applyTimelessRewrite } from "@/features/night-plan/questionActions";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { FormMessage } from "@/features/auth/FormMessage";
import { formatShortDate } from "@/lib/nights/title";
import { archiveLibraryQuestion, deleteLibraryQuestion, keepLibraryQuestion, restoreLibraryQuestion } from "./libraryActions";
import type { LibraryItem } from "./types";

const DIFFICULTY_LABELS = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

/** "Played 4 times · 62% correct" or "Not played yet". */
export function playedLine(item: Pick<LibraryItem, "timesPlayed" | "percentCorrect">): string {
  if (!item.timesPlayed) return "Not played yet";
  const percent = item.percentCorrect === null ? "" : ` · ${item.percentCorrect}% correct`;
  return `${item.timesPlayed} answer${item.timesPlayed === 1 ? "" : "s"}${percent}`;
}

/** "Wed 21 Oct 2026 · The Arc", or "Never" when there's no date. */
export function lastUsedLine(item: Pick<LibraryItem, "lastUsedOn" | "lastUsedVenue">): string {
  if (!item.lastUsedOn) return "Not recorded";
  return [formatShortDate(item.lastUsedOn.slice(0, 10)), item.lastUsedVenue ?? ""].filter(Boolean).join(" · ");
}

type Props = { item: LibraryItem; onEdit: () => void };

function Fact({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="grid min-w-0 gap-0.5">
      <dt className="text-xs font-bold text-ink-600">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

/** What the host can do about a possibly out-of-date question: keep it, use AI's rewording, or edit it. */
function ResolveFlag({ item, onEdit }: Readonly<Props>) {
  const router = useRouter();
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  const run = (action: () => Promise<{ error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      if (result.error) return setProblem(result.error);
      setProblem("");
      router.refresh();
    });
  return (
    <div className="grid gap-2 rounded-md border border-butter-400/60 bg-butter-50 p-3">
      <p className="text-sm text-ink-900">
        <b>Why it may be out of date:</b> {item.outOfDate}
      </p>
      {item.rewrite && (
        <p className="text-sm text-ink-900">
          <b>Suggested rewording:</b> {item.rewrite.question}
          {item.rewrite.answer && <> (answer: {item.rewrite.answer})</>}
        </p>
      )}
      <FormMessage>{problem}</FormMessage>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => keepLibraryQuestion(item.id))} aria-label={`Keep “${item.text}” as it is`}>
          Keep as it is
        </Button>
        {item.rewrite && (
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => run(() => applyTimelessRewrite(item.nightId, item.id))} aria-label={`Use the suggested rewording for “${item.text}”`}>
            Use suggested rewording
          </Button>
        )}
        <Button size="sm" variant="outline" disabled={isPending} onClick={onEdit} aria-label={`Edit “${item.text}” to fix it`}>
          Edit to fix
        </Button>
      </div>
    </div>
  );
}

/** Restores an archived question so it is offered for new nights again. */
function RestoreButton({ item }: Readonly<{ item: LibraryItem }>) {
  const router = useRouter();
  const [problem, setProblem] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        aria-label={`Restore “${item.text}”`}
        onClick={() =>
          startTransition(async () => {
            const result = await restoreLibraryQuestion(item.id);
            if (result.error) return setProblem(result.error);
            router.refresh();
          })
        }
      >
        <RestoreIcon aria-hidden />
        Restore
      </Button>
      <FormMessage>{problem}</FormMessage>
    </>
  );
}

/** One past question: what it asks, how it has played, where it was last used, and what can be done to it. */
export function LibraryQuestionRow({ item, onEdit }: Readonly<Props>) {
  const router = useRouter();
  const isArchived = !!item.archivedAt;
  return (
    <li className="grid gap-2.5 px-3 py-3.5 min-[860px]:px-4">
      <div className="grid gap-1.5">
        <p className="font-semibold break-words">{item.text}</p>
        <p className="flex flex-wrap items-center gap-1.5">
          {isArchived && (
            <Chip variant="secondary">
              <ArchiveIcon aria-hidden />
              Archived
            </Chip>
          )}
          <QuestionTypeChip type={item.type} />
          {item.topic ? <Chip variant="outline">{item.topic}</Chip> : <Chip variant="outline">No topic</Chip>}
          {item.difficulty && <Chip>{DIFFICULTY_LABELS[item.difficulty]}</Chip>}
          {item.outOfDate && !isArchived && <Chip variant="warning">May be out of date</Chip>}
        </p>
      </div>
      <dl className="grid gap-x-4 gap-y-2 min-[600px]:grid-cols-3">
        <Fact label="Answer">{item.answer}</Fact>
        <Fact label="Played">
          {playedLine(item)}
          {item.typeChangedAt && item.percentCorrect !== null && <small className="block text-xs text-ink-600">Measured before the type changed</small>}
        </Fact>
        <Fact label="Last used">{lastUsedLine(item)}</Fact>
      </dl>
      {item.outOfDate && !isArchived && <ResolveFlag item={item} onEdit={onEdit} />}
      <div className="flex flex-wrap gap-2">
        {isArchived ? (
          <RestoreButton item={item} />
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={onEdit} aria-label={`Edit “${item.text}”`}>
              <PencilIcon aria-hidden />
              Edit
            </Button>
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="outline" aria-label={`Archive “${item.text}”`}>
                  <ArchiveIcon aria-hidden />
                  Archive
                </Button>
              }
              title="Archive this question?"
              description={`“${item.text}” won’t be offered when you pick questions for new nights. The past quiz it was asked in (${item.fromTitle || "untitled"}) and its history are kept, and you can restore it any time from “Show archived”.`}
              confirmLabel="Archive question"
              onConfirm={async () => {
                const result = await archiveLibraryQuestion(item.id);
                if (!result.error) router.refresh();
                return result;
              }}
            />
          </>
        )}
        {item.canDelete && (
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="destructive" aria-label={`Delete “${item.text}”`}>
                <Trash2Icon aria-hidden />
                Delete
              </Button>
            }
            title="Delete this question?"
            description={`“${item.text}” was never part of a played or imported quiz, so deleting it loses no history. You can’t undo this.`}
            confirmLabel="Delete question"
            onConfirm={async () => {
              const result = await deleteLibraryQuestion(item.id);
              if (!result.error) router.refresh();
              return result;
            }}
          />
        )}
      </div>
    </li>
  );
}
