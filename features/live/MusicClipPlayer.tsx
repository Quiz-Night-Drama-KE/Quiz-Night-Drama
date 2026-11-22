"use client";

import { useState } from "react";
import { RestoreIcon, PlayIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { formatClipTime } from "@/lib/questions/music";

type MusicClipPlayerProps = { videoId: string; start: number; duration: number };

/**
 * The clip, on the host's device only: play it through the venue speakers. YouTube stops it at
 * the end time itself. Each Play reloads the embed with autoplay, which the click allows with sound.
 * The venue screen never shows the video, since it usually names the artist.
 */
export function clipEmbedUrl({ videoId, start, duration }: MusicClipPlayerProps, isPlaying: boolean): string {
  const params = new URLSearchParams({ start: String(start), end: String(start + duration), rel: "0", playsinline: "1", autoplay: isPlaying ? "1" : "0" });
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
}

export function MusicClipPlayer(clip: Readonly<MusicClipPlayerProps>) {
  const [plays, setPlays] = useState(0);
  return (
    <div className="grid gap-2 rounded-md border border-ink-200 bg-ink-50 p-3">
      <p className="text-sm text-ink-700">
        Plays {clip.duration} seconds from {formatClipTime(clip.start)} on <b>this device</b>. Connect it to the venue speakers; teams only hear it.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="accent" size="sm" onClick={() => setPlays((count) => count + 1)}>
          {plays ? <RestoreIcon aria-hidden /> : <PlayIcon aria-hidden />}
          {plays ? "Replay clip" : "Play clip"}
        </Button>
      </div>
      {/* Remounting on each play restarts the clip from its start. */}
      <iframe
        key={plays}
        title="Music clip"
        src={clipEmbedUrl(clip, plays > 0)}
        allow="autoplay; encrypted-media"
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full max-w-72 rounded-sm border-0"
      />
    </div>
  );
}
