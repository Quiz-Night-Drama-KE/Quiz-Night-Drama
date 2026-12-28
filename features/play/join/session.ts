import "server-only";

import { cookies } from "next/headers";
import { z } from "zod";
import { type Checkin, readCheckin } from "@/lib/live/checkins";
import { buildPlayerView, type PlayerView } from "@/lib/live/playerView";
import { createClient } from "@/lib/supabase/server";

export const TEAM_COOKIE = "tn_team";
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

export type PlayerState =
  | { status: "not_joined" }
  | { status: "ended"; view?: PlayerView }
  | { status: "playing"; view: PlayerView };

// fact: The database raises TNP12 when a phone asks too often.
export class PlayerThrottledError extends Error {
  constructor() {
    super("Slow down a moment, then try again.");
  }
}

async function nightCheckin(supabase: Awaited<ReturnType<typeof createClient>>, token: string, builtIn: Checkin | null): Promise<Checkin | null> {
  const { data, error } = await supabase.rpc("player_checkin", { team_token: token });
  if (error) throw error.code === "TNP12" ? new PlayerThrottledError() : new Error("Couldn't load the check-in");
  const parsed = z.object({ isFrozen: z.boolean(), checkin: z.unknown() }).safeParse(data);
  if (!parsed.success || !parsed.data.isFrozen) return builtIn;
  return readCheckin(parsed.data.checkin);
}

export async function loadPlayerState(): Promise<PlayerState> {
  const token = await teamToken();
  if (!token) return { status: "not_joined" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("player_game_data", { team_token: token });
  if (error) {
    if (error.code === "TNP12") throw new PlayerThrottledError();
    console.error("Couldn't load player view", error.code, error.message);
    throw new Error("Couldn't load player view");
  }
  const view = buildPlayerView(data);
  if (!view) return { status: "ended" };
  if (view.phase === "marking") view.checkin = await nightCheckin(supabase, token, view.checkin);
  return view.phase === "closed" ? { status: "ended", view } : { status: "playing", view };
}

export async function loadPlayerView(): Promise<PlayerView | null> {
  try {
    const state = await loadPlayerState();
    return state.status === "playing" ? state.view : null;
  } catch {
    return null;
  }
}
