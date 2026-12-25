import { NextResponse } from "next/server";
import { loadPlayerState, PlayerThrottledError } from "@/features/play/join/session";

const NO_STORE = { "Cache-Control": "no-store" };

/** Where this phone's team stands in its game. Phones poll it and refetch on game events. */
export async function GET() {
  try {
    return NextResponse.json(await loadPlayerState(), { headers: NO_STORE });
  } catch (error) {
    if (error instanceof PlayerThrottledError) {
      return NextResponse.json({ error: "slow_down", message: error.message }, { status: 429, headers: { ...NO_STORE, "Retry-After": "10" } });
    }
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
}
