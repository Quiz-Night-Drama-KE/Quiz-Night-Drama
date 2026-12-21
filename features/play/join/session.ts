import "server-only";

import { cookies } from "next/headers";
import { buildPlayerView, type PlayerView } from "@/lib/live/playerView";
import { createClient } from "@/lib/supabase/server";

/** The team's token, kept in an httpOnly cookie so page scripts can't read it. */
export const TEAM_COOKIE = "tn_team";
/** A random per-device key, so PIN-guessing limits apply per phone. */
export const DEVICE_COOKIE = "tn_device";

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

export async function teamToken(): Promise<string | null> {
  return (await cookies()).get(TEAM_COOKIE)?.value ?? null;
}

/**
 * Where this phone stands: never joined (or lost its team cookie), its game has finished,
 * or playing. Throws when the database can't be reached, so callers can show a retry.
 */
export type PlayerState =
  | { status: "not_joined" }
  | { status: "ended"; view?: PlayerView }
  | { status: "playing"; view: PlayerView };

export async function loadPlayerState(): Promise<PlayerState> {
  const token = await teamToken();
  if (!token) return { status: "not_joined" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("player_game_data", { team_token: token });
  if (error) {
    console.error("Couldn't load player view", error.code, error.message);
    throw new Error("Couldn't load player view");
  }
  const view = buildPlayerView(data);
  if (!view) return { status: "ended" };
  return view.phase === "closed" ? { status: "ended", view } : { status: "playing", view };
}

/** What this phone's team sees, or null when it isn't in a running game or the game can't be read. */
export async function loadPlayerView(): Promise<PlayerView | null> {
  try {
    const state = await loadPlayerState();
    return state.status === "playing" ? state.view : null;
  } catch {
    return null;
  }
}
