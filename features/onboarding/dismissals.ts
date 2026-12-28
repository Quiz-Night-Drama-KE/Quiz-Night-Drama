"use client";

import { useSyncExternalStore } from "react";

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

export function dismiss(key: string) {
  dismissedInMemory.add(key);
  try {
    localStorage.setItem(key, "1");
  } catch {
  }
  listeners.forEach((listener) => listener());
}

export function undismiss(key: string) {
  dismissedInMemory.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
  }
  listeners.forEach((listener) => listener());
}

export function useIsDismissed(key: string): boolean {
  return useSyncExternalStore(subscribe, () => isStored(key), () => true);
}

export function resetDismissalsForTests() {
  dismissedInMemory.clear();
}
