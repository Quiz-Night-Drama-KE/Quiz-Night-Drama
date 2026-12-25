"use server";

import { getHost } from "@/lib/auth/host";
import { chunks } from "@/lib/supabase/chunks";
import { bulkIds } from "./bulkIds";

export type QuestionNight = {
  id: string;
  title: string;
  nightDate: string | null;
  status: "draft" | "live" | "played";
  imported: boolean;
};

type NightRow = { night_id: string | null; nights: { id: string; title: string; night_date: string | null; status: string; imported: boolean } | null };

/** Live first, then played and imported nights, then drafts; newest first within each. */
const RANK = { live: 0, played: 1, draft: 2 } as const;

/**
 * The nights that hold these questions or copies of them, so the host sees what a delete touches
 * before confirming. Null when the lookup failed.
 */
export async function questionNights(questionIds: string[]): Promise<QuestionNight[] | null> {
  const parsed = bulkIds.safeParse(questionIds);
  if (!parsed.success) return [];
  const host = await getHost();
  if (!host) return null;
  const nights = new Map<string, QuestionNight>();
  for (const chunk of chunks([...new Set(parsed.data)])) {
    const list = chunk.join(",");
    const { data, error } = await host.supabase
      .from("questions")
      .select("night_id, nights!questions_night_id_fkey(id, title, night_date, status, imported)")
      .eq("org_id", host.orgId)
      .not("night_id", "is", null)
      .or(`id.in.(${list}),copied_from.in.(${list})`);
    if (error) return null;
    for (const row of (data ?? []) as unknown as NightRow[]) {
      const night = row.nights;
      if (!night) continue;
      nights.set(night.id, { id: night.id, title: night.title, nightDate: night.night_date, status: night.status as QuestionNight["status"], imported: night.imported });
    }
  }
  return [...nights.values()].sort((a, b) => RANK[a.status] - RANK[b.status] || (b.nightDate ?? "").localeCompare(a.nightDate ?? ""));
}
