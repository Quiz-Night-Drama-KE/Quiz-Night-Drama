import type { Metadata } from "next";
import { PlayerScreen } from "@/features/play/game/PlayerScreen";

export const metadata: Metadata = { title: "Your team – Quiz Night Drama" };

export default function PlayPage() {
  return <PlayerScreen />;
}
