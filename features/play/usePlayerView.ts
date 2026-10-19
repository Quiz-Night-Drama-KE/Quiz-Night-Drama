"use client";

import { useCallback, useEffect, useState } from "react";
import { useGameEvents } from "@/features/live/useGameEvents";
import type { PlayerView } from "@/lib/live/playerView";

/** Loads this phone's view of the game and reloads it whenever the game changes elsewhere. */
export function usePlayerView() {
  const [view, setView] = useState<PlayerView | null | undefined>(undefined);

  const load = useCallback(async () => {
    const response = await fetch("/api/play/state", { cache: "no-store" });
    if (response.ok) setView((await response.json()) as PlayerView | null);
  }, []);

  useEffect(() => {
    // Fetching on mount is the point here: the phone follows a game happening elsewhere.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  const notify = useGameEvents(view?.gameId ?? null, load);

  /** After a successful write, tell other screens and refresh our own view. */
  const refresh = useCallback(async () => {
    notify();
    await load();
  }, [notify, load]);

  return { view, refresh };
}
