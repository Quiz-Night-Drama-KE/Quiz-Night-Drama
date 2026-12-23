"use client";

import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/navigation/tabs";
import type { CheckinTone } from "@/lib/live/checkins";

const TONE_LABELS: Record<CheckinTone, string> = { playful: "Playful", workplace: "Workplace", none: "Off" };

type NightPlanTabsProps = { roundCount: number; checkinTone: CheckinTone; rounds: ReactNode; checkins: ReactNode };

/** A night's rounds and its check-ins, on tabs, so a long list of rounds doesn't bury the check-ins. */
export function NightPlanTabs({ roundCount, checkinTone, rounds, checkins }: Readonly<NightPlanTabsProps>) {
  return (
    <Tabs defaultValue="rounds" className="mt-6 gap-4">
      <TabsList variant="line" aria-label="Plan the night">
        <TabsTrigger value="rounds">
          Rounds <span className="rounded-pill bg-ink-100 px-2 text-sm text-ink-700 tabular-nums">{roundCount}</span>
        </TabsTrigger>
        <TabsTrigger value="checkins">
          Check-ins <span className="rounded-pill bg-ink-100 px-2 text-sm text-ink-700">{TONE_LABELS[checkinTone]}</span>
        </TabsTrigger>
      </TabsList>
      <TabsContent value="rounds">{rounds}</TabsContent>
      <TabsContent value="checkins">{checkins}</TabsContent>
    </Tabs>
  );
}
