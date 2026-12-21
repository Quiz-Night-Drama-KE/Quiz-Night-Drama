import type { Metadata } from "next";
import { VenueScreen } from "@/features/live/venue/VenueScreen";

export const metadata: Metadata = { title: "Venue screen – Quiz Night Drama" };

export default function ScreenPage() {
  return <VenueScreen />;
}
