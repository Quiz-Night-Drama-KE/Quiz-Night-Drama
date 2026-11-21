"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { LibraryIcon, LoaderCircleIcon, ShuffleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUnsavedChanges } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import type { BankFilters as Filters } from "@/lib/bank/filters";
import { isMixedTopic } from "@/lib/bank/filters";
import { pickQuestions } from "@/lib/bank/pick";
import { addFromBank } from "./actions";
import { BankFilters } from "./BankFilters";
import { BankResults } from "./BankResults";
import { FreshnessCheckNotice } from "./FreshnessCheckNotice";
import { TopicTagNotice } from "./TopicTagNotice";
import { useBankSearch } from "./useBankSearch";

function resultsLabel(count: number, topic: string | null): string {
  const what = topic ? `${topic} question` : "past question";
  return `${count} ${what}${count === 1 ? "" : "s"} not yet asked at this venue`;
}

function addLabel(count: number, isAdding: boolean): string {
  if (isAdding) return "Adding…";
  if (!count) return "Add questions";
  return `Add ${count} question${count === 1 ? "" : "s"}`;
}

type BankDialogProps = {
  nightId: string;
  roundId: string;
  topic: string;
  room: number;
};

/** The picker's contents; mounted fresh each time the dialog opens. */
function BankPicker({
  nightId,
  roundId,
  topic,
  room,
  onDone,
}: Readonly<BankDialogProps & { onDone: () => void }>) {
  // A "History" round only ever shows history questions; a general-knowledge round can mix any topic.
  const isMixed = isMixedTopic(topic);
  const [filters, setFilters] = useState<Filters>(isMixed ? {} : { topic });
  const changeFilters = (next: Filters) =>
    setFilters(isMixed ? next : { ...next, topic });
  const { overview, results, error, isSearching, reloadOverview } =
    useBankSearch(nightId, filters);
  const [selected, setSelected] = useState<string[]>([]);
  useUnsavedChanges(selected.length > 0);
  const [addError, setAddError] = useState("");
  const [isAdding, startAdding] = useTransition();
  const router = useRouter();
  const items = results?.items ?? [];
  // Questions stay grouped by night (newest first); within that order, chosen ones come first so a shuffle is easy to review.
  const ordered = [...items].sort(
    (a, b) =>
      (b.fromDate ?? "").localeCompare(a.fromDate ?? "") ||
      Number(selected.includes(b.id)) - Number(selected.includes(a.id)),
  );

  const shuffle = () =>
    setSelected(
      pickQuestions(items, room, { avoidTexts: results?.nightTexts ?? [] }).map(
        (item) => item.id,
      ),
    );
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id)
        ? current.filter((entry) => entry !== id)
        : [...current, id],
    );
  const add = () =>
    startAdding(async () => {
      const result = await addFromBank(nightId, roundId, selected);
      if (result.error) return setAddError(result.error);
      router.refresh();
      onDone();
    });

  return (
    <>
      <TopicTagNotice
        untagged={overview?.untagged ?? 0}
        onTagged={reloadOverview}
      />
      <FreshnessCheckNotice
        unchecked={overview?.unchecked ?? 0}
        onChecked={reloadOverview}
      />
      <BankFilters
        filters={filters}
        overview={overview}
        canChooseTopic={isMixed}
        onChange={changeFilters}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-sm text-ink-600">
          {isSearching
            ? "Searching…"
            : resultsLabel(items.length, isMixed ? null : topic)}
        </p>
        <Button
          size="sm"
          variant="outline"
          disabled={!items.length}
          onClick={shuffle}
          title="Picks at random, favouring questions not asked for a while and avoiding ones that may be out of date, at most 3 from any one past night"
        >
          <ShuffleIcon aria-hidden />
          Shuffle {room}
        </Button>
      </div>
      <FormMessage>{error}</FormMessage>
      {isSearching && !results ? (
        <LoaderCircleIcon
          aria-hidden
          className="mx-auto size-6 animate-spin text-ink-400"
        />
      ) : items.length ? (
        <BankResults
          items={ordered}
          selected={selected}
          room={room}
          onToggle={toggle}
        />
      ) : (
        <p className="rounded-md bg-ink-50 px-4 py-6 text-center text-ink-600">
          No past questions match. Try another topic or fewer filters.
        </p>
      )}
      <FormMessage>{addError}</FormMessage>
      <DialogFooter className="justify-end">
        <DialogClose render={<Button variant="outline" type="button" />}>
          Cancel
        </DialogClose>
        <Button disabled={!selected.length || isAdding} onClick={add}>
          {addLabel(selected.length, isAdding)}
        </Button>
      </DialogFooter>
    </>
  );
}

/** "Pick from your questions": fill a round from earlier quizzes, by hand or by shuffle, without AI. */
export function BankDialog(
  props: Readonly<BankDialogProps & { disabled?: boolean }>,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);
  return (
    <>
      <Button
        size="sm"
        disabled={props.disabled}
        onClick={() => {
          setOpenCount((count) => count + 1);
          setIsOpen(true);
        }}
      >
        <LibraryIcon aria-hidden />
        Pick from your questions
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(760px,calc(100vw-1.5rem))]">
          <DialogTitle>Pick from your questions</DialogTitle>
          <DialogDescription className="-mt-2 text-ink-600">
            {isMixedTopic(props.topic)
              ? "Any topic"
              : `${props.topic} questions`}{" "}
            not yet asked at this venue. Room for {props.room} more.
          </DialogDescription>
          <BankPicker
            key={openCount}
            {...props}
            onDone={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
