"use client";

import { useCallback, useEffect, useState } from "react";
import { useGameEvents } from "@/features/live/useGameEvents";
import type { PlayerView } from "@/lib/live/playerView";

/** Where this phone stands, as /api/play/state reports it. */
export type PlayerStatus = "loading" | "error" | "not_joined" | "ended" | "playing";

const RETRY_MS = 5000;

type StateResponse =
  | { status: "not_joined" }
  | { status: "ended"; view?: PlayerView }
  | { status: "playing"; view: PlayerView };

function isOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

/**
 * Loads this phone's view of the game and reloads it whenever the game changes elsewhere.
 * A failed load keeps the last good view on screen and sets isReconnecting, so a phone that
 * drops Wi-Fi mid-round still shows its questions. Coming back online or back to the tab reloads at once.
 */
export function usePlayerView() {
  const [status, setStatus] = useState<PlayerStatus>("loading");
  const [view, setView] = useState<PlayerView | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/play/state", { cache: "no-store" });
      if (!response.ok) throw new Error(`State request failed: ${response.status}`);
      const state = (await response.json()) as StateResponse;
      setIsReconnecting(false);
      setStatus(state.status);
      setView("view" in state ? state.view ?? null : null);
    } catch {
      setIsReconnecting(true);
      setStatus((current) => (current === "loading" ? "error" : current));
    }
  }, []);

  useEffect(() => {
    // Fetching on mount is the point here: the phone follows a game happening elsewhere.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const goneOffline = () => setIsReconnecting(true);
    const reloadWhenVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    const reload = () => void load();
    window.addEventListener("online", reload);
    window.addEventListener("offline", goneOffline);
    document.addEventListener("visibilitychange", reloadWhenVisible);
    if (!isOnline()) goneOffline();
    return () => {
      window.removeEventListener("online", reload);
      window.removeEventListener("offline", goneOffline);
      document.removeEventListener("visibilitychange", reloadWhenVisible);
    };
  }, [load]);

  // Before the first successful load there's no game to poll, so keep retrying on our own.
  useEffect(() => {
    if (status !== "error") return;
    const timer = setInterval(() => void load(), RETRY_MS);
    return () => clearInterval(timer);
  }, [status, load]);

  // Phones only listen: game channels are private and only the host's organization may broadcast.
  // The host's screen picks up new answers on its next poll.
  // Polls every 4 s, or every 15 s while realtime is connected (about 50 phones at a venue).
  useGameEvents(status === "playing" ? (view?.gameId ?? null) : null, load, 4000, 15000);

  return { status, view, isReconnecting, refresh: load };
}
