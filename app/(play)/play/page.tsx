import type { Metadata } from "next";
import { PlayerScreen } from "@/features/play/PlayerScreen";

export const metadata: Metadata = { title: "Your team · Trivia Night" };

export default function PlayPage() {
  return <PlayerScreen />;
}
