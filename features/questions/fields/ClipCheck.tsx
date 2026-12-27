"use client";

import { useState } from "react";
import { PlayIcon, RestoreIcon, WarningIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { clipEmbedUrl, formatClipTime } from "@/lib/questions/music";
import type { YouTubeVideoCheck } from "./musicActions";

const TIP = "Lyric videos and audio uploads (often from a “Topic” channel) play best. Many official music videos only play on YouTube itself.";

type ClipCheckProps = {
  /** What YouTube said about the pasted video; null while nothing is pasted or it's being checked. */
  check: YouTubeVideoCheck["status"] | null;
  title: string;
  clip: { videoId: string; start: number; duration: number } | null;
};

/**
 * Under the link: whether the video can play in the app, with a tip only when it can't, and a preview
 * of exactly the snippet teams will hear, so the host can move the start time until it's right.
 */
export function ClipCheck({ check, title, clip }: Readonly<ClipCheckProps>) {
  const [plays, setPlays] = useState(0);
  if (check === "blocked" || check === "missing") {
    return (
      <div role="alert" className="grid gap-1 rounded-md border border-warning/30 bg-warning-bg px-3 py-2 text-sm text-ink-900">
        <p className="flex items-start gap-2 font-bold">
          <WarningIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
          {check === "blocked" ? "This video won’t play on the night: its owner only allows it on YouTube." : "This video can’t be found. It may be private or removed."}
        </p>
        <p className="ps-6 text-ink-700">{TIP} Search YouTube for the song with “lyrics” or “audio”.</p>
      </div>
    );
  }
  if (check !== "playable" || !clip) return null;
  return (
    <div className="grid gap-2">
      <p className="text-sm text-ink-600">
        Found “{title}”. It can play on the night. Check the song and artist below.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setPlays((count) => count + 1)}>
          {plays ? <RestoreIcon aria-hidden /> : <PlayIcon aria-hidden />}
          {plays ? "Play the snippet again" : "Preview the snippet"}
        </Button>
        <span className="text-sm text-ink-600 tabular-nums">
          {formatClipTime(clip.start)} to {formatClipTime(clip.start + clip.duration)}
        </span>
      </div>
      {plays > 0 && (
        // Remounting on each play restarts the snippet; YouTube stops it at the end time.
        <iframe
          key={`${plays}-${clip.start}-${clip.duration}`}
          title="Snippet preview"
          src={clipEmbedUrl(clip, true)}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          className="aspect-video w-full max-w-72 rounded-sm border-0"
        />
      )}
    </div>
  );
}

export { TIP as CLIP_TIP };
