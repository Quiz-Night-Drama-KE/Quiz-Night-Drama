"use client";

import { useSyncExternalStore } from "react";

/**
 * One-time onboarding pieces (the welcome tour, page tips) remember that the host closed them,
 * in this browser only. A close also lasts for this page view when storage is blocked.
 */
const dismissedInMemory = new Set<string>();
const listeners = new Set<() => void>();

function isStored(key: string): boolean {
  if (dismissedInMemory.has(key)) return true;
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** Remembers that the host closed this piece of onboarding. */
export function dismiss(key: string) {
  dismissedInMemory.add(key);
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Private browsing or blocked storage: it shows again on the next visit.
  }
  listeners.forEach((listener) => listener());
}

/** Brings a closed piece of onboarding back, e.g. "Take the tour" from the account menu. */
export function undismiss(key: string) {
  dismissedInMemory.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // Blocked storage: nothing was stored, so forgetting the in-memory close is enough.
  }
  listeners.forEach((listener) => listener());
}

/** Whether the host has closed it. Hidden until the browser has been asked, so a closed tip never flashes. */
export function useIsDismissed(key: string): boolean {
  return useSyncExternalStore(subscribe, () => isStored(key), () => true);
}

/** Test hook: forget in-memory dismissals. */
export function resetDismissalsForTests() {
  dismissedInMemory.clear();
}
