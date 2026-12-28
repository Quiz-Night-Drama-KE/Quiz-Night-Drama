import { NextResponse } from "next/server";
import { getVenueView } from "@/features/live/venueView/venue";

export async function GET() {
  return NextResponse.json(await getVenueView(), { headers: { "Cache-Control": "no-store" } });
}
