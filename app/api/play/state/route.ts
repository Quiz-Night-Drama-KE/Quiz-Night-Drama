import { NextResponse } from "next/server";
import { loadPlayerView } from "@/features/play/session";

/** The current state for this phone's team. Phones poll it and refetch on game events. */
export async function GET() {
  const view = await loadPlayerView();
  return NextResponse.json(view, { headers: { "Cache-Control": "no-store" } });
}
