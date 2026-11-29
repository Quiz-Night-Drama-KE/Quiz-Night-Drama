"use client";

import { useRouter } from "next/navigation";
import { ArchiveIcon, PencilIcon, Trash2Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { QuestionTypeChip } from "@/features/questions/questionTypes";
import { archiveLibraryQuestion, deleteLibraryQuestion } from "./libraryActions";
import { Fact, lastUsedLine, playedLine, ResolveFlag, RestoreButton } from "./LibraryQuestionParts";
import type { LibraryItem } from "./types";

type Props = { item: LibraryItem; onEdit: () => void };

const DIFFICULTY_LABELS = { easy: "Easy", medium: "Medium", hard: "Hard" } as const;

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
            <Chip>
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
                <Button size="sm" variant="destructive" aria-label={`Archive “${item.text}”`}>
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
