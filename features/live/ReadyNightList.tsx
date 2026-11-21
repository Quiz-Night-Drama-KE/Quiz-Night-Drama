"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Chip } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { PaginationFor, usePagination } from "@/components/ui/pagination";
import { FormMessage } from "@/features/auth/FormMessage";
import { approveQuestions } from "@/features/night-plan/questionActions";
import { nightSummary } from "@/lib/nights/title";
import type { ReadyNight } from "./queries";
import { StartNightButton } from "./StartNightButton";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** "Approve all" for one round's questions still to review. */
function ApproveAllButton({ nightId, questionIds, topic }: Readonly<{ nightId: string; questionIds: string[]; topic: string }>) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const approve = () =>
    startTransition(async () => {
      const result = await approveQuestions(nightId, questionIds);
      setError(result.error ?? "");
      if (!result.error) router.refresh();
    });
  return (
    <>
      <Button variant="outline" size="sm" disabled={isPending} onClick={approve} aria-label={topic ? `Approve all in ${topic}` : "Approve all"}>
        {isPending ? "Approving…" : "Approve all"}
      </Button>
      <FormMessage>{error}</FormMessage>
    </>
  );
}

function NightStatus({ night }: Readonly<{ night: ReadyNight }>) {
  const { readiness } = night;
  const isReady = !readiness.blocker;
  const hasRounds = night.roundCount > 0 && readiness.questionCount > 0;
  return (
    <div className="grid gap-2">
      <Chip variant={isReady ? "success" : "warning"} className="justify-self-start">
        {isReady ? "Ready" : "Not ready yet"}
      </Chip>
      {!hasRounds && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm">{readiness.blocker}</p>
          <Link href={`/plan/${night.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Open the plan
          </Link>
        </div>
      )}
      {night.toReview.map((group) => (
        <div key={group.roundId ?? "none"} className="flex flex-wrap items-center gap-3">
          <p className="text-sm">
            {plural(group.questionIds.length, "question")} to review{group.topic && ` in ${group.topic}`}
          </p>
          <Link href={`/plan/${night.id}#review-heading`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Review now
          </Link>
          <ApproveAllButton nightId={night.id} questionIds={group.questionIds} topic={group.topic} />
        </div>
      ))}
      {night.shortRounds.map((round) => (
        <div key={round.roundId} className="flex flex-wrap items-center gap-3">
          <p className="text-sm">
            {round.topic || "A round"} needs {plural(round.missing, "more question")}
          </p>
          <Link href={`/plan/${night.id}`} className={buttonVariants({ variant: "outline", size: "sm" })} aria-label={`Fill it: ${round.topic || "this round"}`}>
            Fill it
          </Link>
        </div>
      ))}
    </div>
  );
}

/** Every draft night with its status: start it, or what to fix first. 10 at a time. */
export function ReadyNightList({ nights }: Readonly<{ nights: ReadyNight[] }>) {
  const pager = usePagination(nights);
  return (
    <div className="grid gap-3">
      <ul className="grid gap-3">
        {pager.pageItems.map((night) => (
          <li key={night.id} className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-ink-200 bg-white p-4">
            <div className="grid min-w-0 flex-1 gap-2">
              <div>
                <h2 className="font-display text-lg font-extrabold">{night.title}</h2>
                <p className="text-sm text-ink-600">{nightSummary(night)}</p>
              </div>
              <NightStatus night={night} />
            </div>
            {!night.readiness.blocker && <StartNightButton nightId={night.id} defaultMaxTeams={night.venueDefaults.maxTeams} defaultPlayersPerTeam={night.venueDefaults.playersPerTeam} />}
          </li>
        ))}
      </ul>
      <PaginationFor pager={pager} label="quiz nights" />
    </div>
  );
}
