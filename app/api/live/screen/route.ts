import { NextResponse } from "next/server";
import { getVenueView } from "@/features/live/venueView/venue";

/** The venue screen's state, for the signed-in host's running game. */
export async function GET() {
  return NextResponse.json(await getVenueView(), { headers: { "Cache-Control": "no-store" } });
}
