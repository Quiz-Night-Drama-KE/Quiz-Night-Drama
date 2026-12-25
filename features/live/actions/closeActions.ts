"use server";

import { getHost } from "@/lib/auth/host";
import { id, refresh, SIGNED_OUT, type ActionResult } from "./liveActionHelpers";

/** What the host sees for each refusal from public.close_game. */
const CLOSE_ERRORS: Record<string, string> = {
  TNC01: "That game isn’t running.",
  TNC02: "Finish the quiz before closing the night.",
  TNC03: "Settle every flagged mark before closing the night.",
};

/**
 * Closes a finished night in one database transaction (public.close_game): records where each
 * question was used (so it isn't repeated at this venue), adds the results to each question's
 * difficulty statistics once, and moves the night to Quizzes. Safe to retry: a night already saved
 * succeeds without counting anything again.
 */
export async function closeGame(gameId: string): Promise<ActionResult> {
  if (!id.safeParse(gameId).success) return { error: "That game isn’t running." };
  const host = await getHost();
  if (!host) return { error: SIGNED_OUT };
  const { error } = await host.supabase.rpc("close_game", { target_game_id: gameId });
  if (error) return { error: CLOSE_ERRORS[error.code ?? ""] ?? "The results couldn’t be saved. Try again." };
  refresh();
  return {};
}
