"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

/** The game moved on. The database sends it on every game update; the host's screen sends it too. */
const CHANGED = "changed";
/** A team answered, joined, left, checked in or flagged a mark. Sent by the database. */
const ACTIVITY = "activity";
/** A burst of team activity (everyone answering at the buzzer) reloads at most this often. */
export const ACTIVITY_THROTTLE_MS = 600;

type GameEventOptions = {
  pollMs?: number;
  /** While realtime is connected, poll this often instead: broadcasts carry the changes. */
  connectedPollMs?: number;
  /** Also reload on team activity. Only the venue screen and the host need this; phones don't. */
  onActivity?: boolean;
};

/**
 * Keeps a screen in step with a live game. The database broadcasts on the game's channel the moment
 * anything is saved, and every screen on it reloads. Polling backs it up, so a
 * dropped connection only delays updates (design.md: if realtime drops, phones poll).
 * No polling while the screen is hidden (the caller reloads when it comes back).
 * Reloads never overlap: a change during a reload runs one more after it.
 */
export function useGameEvents(
  gameId: string | null,
  onChange: () => unknown,
  { pollMs = 4000, connectedPollMs = pollMs, onActivity = false }: GameEventOptions = {},
) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  useEffect(() => {
    if (!gameId) return;
    const supabase = createClient();
    let isConnected = false;
    let lastPoll = Date.now();
    let isLoading = false;
    let isQueued = false;
    let activityTimer: ReturnType<typeof setTimeout> | null = null;
    let lastActivityReload = 0;

    const reload = () => {
      lastPoll = Date.now();
      if (isLoading) {
        isQueued = true;
        return;
      }
      const result = onChangeRef.current();
      if (!(result instanceof Promise)) return;
      isLoading = true;
      const done = () => {
        isLoading = false;
        if (isQueued) {
          isQueued = false;
          reload();
        }
      };
      // A failed reload is retried by the next change or poll.
      result.then(done, done);
    };
    // The first answer reloads at once; the rest of a burst share one reload a moment later.
    const reloadForActivity = () => {
      if (activityTimer) return;
      const wait = Math.max(0, lastActivityReload + ACTIVITY_THROTTLE_MS - Date.now());
      activityTimer = setTimeout(() => {
        activityTimer = null;
        lastActivityReload = Date.now();
        reload();
      }, wait);
    };

    const channel = supabase
      // Private: Realtime checks the realtime.messages policies (anyone listens, members broadcast).
      .channel(`game:${gameId}`, { config: { private: true } })
      .on("broadcast", { event: CHANGED }, reload);
    if (onActivity) channel.on("broadcast", { event: ACTIVITY }, reloadForActivity);
    channel.subscribe((status) => {
      isConnected = status === "SUBSCRIBED";
    });
    channelRef.current = channel;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (Date.now() - lastPoll < (isConnected ? connectedPollMs : pollMs) - 50) return;
      reload();
    }, pollMs);
    return () => {
      clearInterval(timer);
      if (activityTimer) clearTimeout(activityTimer);
      channelRef.current = null;
      supabase.removeChannel(channel).catch(() => undefined);
    };
  }, [gameId, pollMs, connectedPollMs, onActivity]);

  return useCallback(() => {
    channelRef.current?.send({ type: "broadcast", event: CHANGED, payload: {} }).catch(() => undefined);
  }, []);
}
