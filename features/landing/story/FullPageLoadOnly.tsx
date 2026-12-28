"use client";

import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};

function useIsFullPageLoad(): boolean {
  const isServerHtml = useSyncExternalStore(subscribeToNothing, () => false, () => true);
  const [isFullPageLoad] = useState(isServerHtml);
  return isFullPageLoad;
}

function markAsSeen(storageKey: string) {
  try {
    sessionStorage.setItem(storageKey, "1");
  } catch {}
}

export function FullPageLoadOnly({ storageKey, children }: Readonly<{ storageKey: string; children: ReactNode }>) {
  const isFullPageLoad = useIsFullPageLoad();
  useEffect(() => markAsSeen(storageKey), [storageKey]);
  return isFullPageLoad ? children : null;
}
