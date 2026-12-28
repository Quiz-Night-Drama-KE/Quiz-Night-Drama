"use client";

import { useCallback, useEffect, useState } from "react";
import { useGameEvents } from "@/features/live/useGameEvents";
import type { PlayerView } from "@/lib/live/playerView";

export type PlayerStatus = "loading" | "error" | "not_joined" | "ended" | "playing";

const RETRY_MS = 5000;

type StateResponse =
  | { status: "not_joined" }
  | { status: "ended"; view?: PlayerView }
  | { status: "playing"; view: PlayerView };

function isOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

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

  useEffect(() => {
    if (status !== "error") return;
    const timer = setInterval(() => void load(), RETRY_MS);
    return () => clearInterval(timer);
  }, [status, load]);

  useGameEvents(status === "playing" ? (view?.gameId ?? null) : null, load, { pollMs: 4000, connectedPollMs: 15000 });

  return { status, view, isReconnecting, refresh: load };
}
