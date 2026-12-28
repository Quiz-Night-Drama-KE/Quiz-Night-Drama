import { useEffect } from "react";
import type { Decision } from "@/features/import/review";

const SHORTCUTS: Record<string, Decision> = { k: "approve", l: "reject" };

type ImportShortcuts = {
  onDecide: (decision: Decision) => void;
  isPaused: boolean;
  cannotKeep: boolean;
};

export function useImportShortcuts({ onDecide, isPaused, cannotKeep }: ImportShortcuts) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest(
          "input, textarea, select, [role=combobox], [role=listbox], [contenteditable=true]",
        )
      )
        return;
      const shortcut = SHORTCUTS[event.key.toLowerCase()];
      if (!shortcut || isPaused || (shortcut === "approve" && cannotKeep))
        return;
      event.preventDefault();
      onDecide(shortcut);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onDecide, isPaused, cannotKeep]);
}
