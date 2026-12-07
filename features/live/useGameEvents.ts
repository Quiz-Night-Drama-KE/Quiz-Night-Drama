"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

const EVENT = "changed";

/**
 * Keeps a screen in step with a live game. Whoever changes the game calls notify();
 * everyone else on the game's channel gets onChange. Polling backs it up, so a
 * dropped connection only delays updates (design.md: if realtime drops, phones poll).
 * No polling while the screen is hidden (the caller reloads when it comes back). While the
 * realtime connection is up, polls every connectedPollMs instead, since broadcasts carry changes.
 */
export function useGameEvents(gameId: string | null, onChange: () => void, pollMs = 4000, connectedPollMs = pollMs) {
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
    const channel = supabase
      // Private: Realtime checks the realtime.messages policies (anyone listens, members broadcast).
      .channel(`game:${gameId}`, { config: { private: true } })
      .on("broadcast", { event: EVENT }, () => onChangeRef.current())
      .subscribe((status) => {
        isConnected = status === "SUBSCRIBED";
      });
    channelRef.current = channel;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      if (Date.now() - lastPoll < (isConnected ? connectedPollMs : pollMs) - 50) return;
      lastPoll = Date.now();
      onChangeRef.current();
    }, pollMs);
    return () => {
      clearInterval(timer);
      channelRef.current = null;
      supabase.removeChannel(channel).catch(() => undefined);
    };
  }, [gameId, pollMs, connectedPollMs]);

  return useCallback(() => {
    channelRef.current?.send({ type: "broadcast", event: EVENT, payload: {} }).catch(() => undefined);
  }, []);
}
