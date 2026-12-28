"use client";

import { useCallback, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

const CHANGED = "changed";
const ACTIVITY = "activity";
export const ACTIVITY_THROTTLE_MS = 600;

type GameEventOptions = {
  pollMs?: number;
  connectedPollMs?: number;
  onActivity?: boolean;
};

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
      result.then(done, done);
    };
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
      // fact: Realtime only checks the realtime.messages policies on private channels.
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
