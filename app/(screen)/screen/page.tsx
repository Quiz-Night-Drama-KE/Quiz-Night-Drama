import type { Metadata } from "next";
import { VenueScreen } from "@/features/live/VenueScreen";

export const metadata: Metadata = { title: "Venue screen · Trivia Night" };

export default function ScreenPage() {
  return <VenueScreen />;
}
