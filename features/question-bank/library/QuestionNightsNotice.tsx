"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/feedback/badge";
import { Notice } from "@/components/ui/feedback/notice";
import { formatShortDate } from "@/lib/nights/title";
import { type QuestionNight, questionNights } from "../libraryData/questionNights";

/** Nights listed by name before the rest are counted. */
const SHOWN = 6;

const STATUS: Record<string, { label: string; variant: "success" | "warning" | "outline" }> = {
  live: { label: "Live now", variant: "success" },
  played: { label: "Played", variant: "warning" },
  imported: { label: "Imported", variant: "warning" },
  draft: { label: "Planned", variant: "outline" },
};

const nightCount = (count: number) => `${count} night${count === 1 ? "" : "s"}`;

function statusOf(night: QuestionNight) {
  return STATUS[night.imported ? "imported" : night.status];
}

/** What a delete would do, in words, given the nights the questions are in. */
export function nightsWarning(nights: QuestionNight[], isBulk: boolean): { title: string; body: string } {
  const it = isBulk ? "they" : "it";
  const live = nights.some((night) => night.status === "live");
  if (live) return { title: "In the night that’s live", body: `Delete ${isBulk ? "them" : "it"} once that night ends.` };
  const past = nights.filter((night) => night.status === "played").length;
  const title = `Used in ${nightCount(nights.length)}`;
  const removed = `Deleting removes ${isBulk ? "them" : "it"} from ${nights.length === 1 ? "that night" : `all ${nights.length}`}.`;
  if (!past) return { title, body: removed };
  return {
    title,
    body: `${removed} ${past === 1 ? "One was" : `${past} were`} already played: the teams’ answers and points for ${isBulk ? "these questions" : it} go too, so those scores and rankings change.`,
  };
}

/**
 * Shown in the delete confirmation: the nights that use the questions (or copies of them), each with
 * its status and a link, so the host knows what goes before confirming. Nothing when they're unused.
 */
export function QuestionNightsNotice({ questionIds }: Readonly<{ questionIds: string[] }>) {
  const [nights, setNights] = useState<QuestionNight[] | null | undefined>(undefined);
  const key = questionIds.join(",");

  useEffect(() => {
    let isCurrent = true;
    questionNights(key.split(",")).then(
      (found) => isCurrent && setNights(found),
      () => isCurrent && setNights(null),
    );
    return () => {
      isCurrent = false;
    };
  }, [key]);

  if (nights === undefined) return <p className="text-sm text-ink-600">Checking which nights use {questionIds.length === 1 ? "it" : "them"}…</p>;
  if (nights === null) return <Notice tone="warning">We couldn’t check which nights use {questionIds.length === 1 ? "it" : "them"}. Deleting removes {questionIds.length === 1 ? "it" : "them"} from every night, played ones included.</Notice>;
  if (!nights.length) return null;

  const { title, body } = nightsWarning(nights, questionIds.length > 1);
  const live = nights.some((night) => night.status === "live");
  return (
    <Notice tone={live ? "danger" : "warning"} title={title} role="status">
      <p>{body}</p>
      <ul className="mt-1 grid gap-1">
        {nights.slice(0, SHOWN).map((night) => {
          const status = statusOf(night);
          return (
            <li key={night.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <Link href={`/nights/${night.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-3">
                {night.title}
              </Link>
              {night.nightDate && <span className="text-sm text-ink-600">{formatShortDate(night.nightDate)}</span>}
              <Badge variant={status.variant}>{status.label}</Badge>
            </li>
          );
        })}
      </ul>
      {nights.length > SHOWN && <p className="text-sm text-ink-600">and {nightCount(nights.length - SHOWN)} more</p>}
    </Notice>
  );
}
