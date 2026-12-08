import { useId } from "react";
import { MonitorIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Toggle } from "@/components/ui/toggle";
import type { useScreenWakeLock } from "./useScreenWakeLock";

type Props = { wakeLock: ReturnType<typeof useScreenWakeLock> };

/**
 * "Keep screen awake" as a row that says whether it's on, so a team can tell at a glance. The button's
 * name is just its title (the On/Off chip repeats aria-pressed, so it's hidden from screen readers);
 * the hint sits under it as its description.
 */
export function WakeLockToggle({ wakeLock }: Readonly<Props>) {
  const hintId = useId();
  if (!wakeLock.supported) return null;
  return (
    <div className="grid gap-1">
      <Toggle
        variant="tile"
        pressed={wakeLock.enabled}
        onPressedChange={wakeLock.setKeepAwake}
        aria-describedby={hintId}
        className="min-h-12 w-full justify-between gap-3 px-3.5 py-2"
      >
        <span className="flex items-center gap-3">
          <MonitorIcon aria-hidden className="size-5" />
          Keep screen awake
        </span>
        <Chip variant={wakeLock.enabled ? "success" : "default"} aria-hidden>
          {wakeLock.enabled ? "On" : "Off"}
        </Chip>
      </Toggle>
      <p id={hintId} className="text-sm text-ink-600">
        So the phone doesn’t lock between questions.
      </p>
      {wakeLock.error && (
        <p role="alert" className="text-sm text-danger">
          {wakeLock.error}
        </p>
      )}
    </div>
  );
}
