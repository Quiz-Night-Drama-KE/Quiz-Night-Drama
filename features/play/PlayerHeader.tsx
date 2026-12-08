import { useEffect, useRef, useState } from "react";
import { TeamAvatar } from "@/components/brand/TeamAvatar";
import { CheckIcon, CopyIcon, SettingsIcon } from "@/components/icons";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PlayerView } from "@/lib/live/playerView";
import type { useScreenWakeLock } from "./useScreenWakeLock";
import { WakeLockToggle } from "./WakeLockToggle";

type Props = { view: PlayerView; wakeLock: ReturnType<typeof useScreenWakeLock> };

/** Team identity, and the score once there is one, with less-used phone controls tucked out of the way. */
export function PlayerHeader({ view, wakeLock }: Readonly<Props>) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  // Before any marks, "0 pts" says nothing.
  const hasScore = view.marked.length > 0 || view.result !== null;
  const optionsRef = useRef<HTMLDetailsElement>(null);

  // Phone options close on a tap outside them, or Escape, like any other popup.
  useEffect(() => {
    const close = (event: PointerEvent | KeyboardEvent) => {
      const options = optionsRef.current;
      if (!options?.open) return;
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !options.contains(event.target as Node)) options.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  const copyTeamCode = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard is unavailable.");
      await navigator.clipboard.writeText(view.team.code ?? "");
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex min-w-0 flex-1 basis-44 items-center gap-3">
        <TeamAvatar avatar={view.team.avatar} colour={view.team.colour} className="size-10 shrink-0 min-[360px]:size-12" />
        <div className="min-w-0">
          <h1 className="line-clamp-2 font-display text-[1.5rem] break-words leading-tight font-extrabold">{view.team.name}</h1>
          <p className="line-clamp-2 text-sm break-words text-ink-600">{view.title}</p>
        </div>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        {hasScore && (
          <Chip variant="info" className="text-base">
            {view.score} pts
          </Chip>
        )}
        <details ref={optionsRef} className="relative">
          <summary aria-label="Phone options" className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-ink-700 hover:bg-ink-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">
            <SettingsIcon aria-hidden />
          </summary>
          <div className="absolute right-0 top-full z-20 mt-2 grid max-h-[calc(100dvh-8rem)] w-72 max-w-[calc(100vw-2rem)] gap-3 overflow-y-auto rounded-lg border border-ink-200 bg-white p-3 shadow-lg">
            <p className="font-bold">Phone options</p>
            <WakeLockToggle wakeLock={wakeLock} />
            {view.team.code && (
              <div className="grid gap-2 border-t border-ink-200 pt-3">
                <p className="text-sm text-ink-600">Switching phones? Enter the game PIN, then this team code.</p>
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-base font-bold tracking-[0.15em] text-ink-900">{view.team.code}</code>
                  <Button type="button" variant="outline" size="sm" onClick={() => void copyTeamCode()}>
                    {copyState === "copied" ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
                    {copyState === "copied" ? "Copied" : "Copy code"}
                  </Button>
                </div>
                {copyState === "error" && <p role="alert" className="text-sm text-danger">Couldn’t copy. Select the code to copy it manually.</p>}
                {copyState === "copied" && <p role="status" className="text-sm text-success">Team code copied.</p>}
              </div>
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
