"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

const EVENT = "changed";

/**
 * Keeps a screen in step with a live game. Whoever changes the game calls notify();
 * everyone else on the game's channel gets onChange. Polling backs it up, so a
 * dropped connection only delays updates (design.md: if realtime drops, phones poll).
 */
export function useGameEvents(gameId: string | null, onChange: () => void, pollMs = 4000) {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  useEffect(() => {
    if (!gameId) return;
    const supabase = createClient();
    const channel = supabase
      // Private: Realtime checks the realtime.messages policies (anyone listens, members broadcast).
      .channel(`game:${gameId}`, { config: { private: true } })
      .on("broadcast", { event: EVENT }, () => onChangeRef.current())
      .subscribe();
    channelRef.current = channel;
    const timer = setInterval(() => onChangeRef.current(), pollMs);
    return () => {
      clearInterval(timer);
      channelRef.current = null;
      supabase.removeChannel(channel).catch(() => undefined);
    };
  }, [gameId, pollMs]);

  return useCallback(() => {
    channelRef.current?.send({ type: "broadcast", event: EVENT, payload: {} }).catch(() => undefined);
  }, []);
}
