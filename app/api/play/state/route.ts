import { NextResponse } from "next/server";
import { loadPlayerState } from "@/features/play/join/session";

const NO_STORE = { "Cache-Control": "no-store" };

/** Where this phone's team stands in its game. Phones poll it and refetch on game events. */
export async function GET() {
  try {
    return NextResponse.json(await loadPlayerState(), { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
}
