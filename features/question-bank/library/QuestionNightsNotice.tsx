"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/feedback/badge";
import { Notice } from "@/components/ui/feedback/notice";
import { formatShortDate } from "@/lib/nights/title";
import { type QuestionNight, questionNights } from "../libraryData/questionNights";
import { plural } from "@/lib/format/plural";

/** Nights listed by name before the rest are counted. */
const SHOWN = 6;

const STATUS: Record<string, { label: string; variant: "success" | "warning" | "outline" }> = {
  live: { label: "Live now", variant: "success" },
  played: { label: "Played", variant: "warning" },
  imported: { label: "Imported", variant: "warning" },
  draft: { label: "Planned", variant: "outline" },
};


function statusOf(night: QuestionNight) {
  return STATUS[night.imported ? "imported" : night.status];
}

/** Whether these nights stop a delete: one is live, or played (or imported) and needs its questions. */
export function isDeleteBlocked(nights: QuestionNight[] | null | undefined): boolean {
  return !!nights?.some((night) => night.status === "played" || night.status === "live");
}

/** What a delete would do, in words, given the nights the questions are in. */
export function nightsWarning(nights: QuestionNight[], isBulk: boolean): { title: string; body: string; isBlocked: boolean } {
  const live = nights.some((night) => night.status === "live");
  if (live) return { title: "In the night that’s live", body: `Delete ${isBulk ? "them" : "it"} once that night ends.`, isBlocked: true };
  const played = nights.filter((night) => night.status === "played").length;
  if (played) {
    return {
      title: `Asked on ${played === 1 ? "a played night" : `${played} played nights`}`,
      body: `${isBulk ? "These questions stay" : "This question stays"}, because ${played === 1 ? "that night’s" : "those nights’"} results need ${isBulk ? "them" : "it"}. Only questions in the library or on planned nights can be deleted.`,
      isBlocked: true,
    };
  }
  return {
    title: `Used in ${plural(nights.length, "night")}`,
    body: `Deleting removes ${isBulk ? "them" : "it"} from ${nights.length === 1 ? "that planned night" : `all ${nights.length} planned nights`}.`,
    isBlocked: false,
  };
}

/**
 * The nights that use the questions (or copies of them), looked up while `isActive`. Undefined while
 * checking, null when the lookup failed.
 */
export function useQuestionNights(questionIds: string[], isActive: boolean): QuestionNight[] | null | undefined {
  const [found, setFound] = useState<{ key: string; nights: QuestionNight[] | null } | null>(null);
  const key = questionIds.join(",");

  useEffect(() => {
    if (!isActive) return;
    let isCurrent = true;
    questionNights(key.split(",")).then(
      (nights) => isCurrent && setFound({ key, nights }),
      () => isCurrent && setFound({ key, nights: null }),
    );
    return () => {
      isCurrent = false;
    };
  }, [key, isActive]);

  return found?.key === key ? found.nights : undefined;
}

/**
 * Shown in the delete confirmation: the nights that use the questions, each with its status and a
 * link. Played nights block the delete; planned ones only need confirming. Nothing when they're unused.
 */
export function QuestionNightsNotice({ nights, count }: Readonly<{ nights: QuestionNight[] | null | undefined; count: number }>) {
  const them = count === 1 ? "it" : "them";
  if (nights === undefined) return <p className="text-sm text-ink-600">Checking which nights use {them}…</p>;
  if (nights === null) return <Notice tone="warning">We couldn’t check which nights use {them}. Close this and try again.</Notice>;
  if (!nights.length) return null;

  const { title, body, isBlocked } = nightsWarning(nights, count > 1);
  return (
    <Notice tone={isBlocked ? "danger" : "warning"} title={title} role="status">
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
      {nights.length > SHOWN && <p className="text-sm text-ink-600">and {plural(nights.length - SHOWN, "night")} more</p>}
    </Notice>
  );
}
