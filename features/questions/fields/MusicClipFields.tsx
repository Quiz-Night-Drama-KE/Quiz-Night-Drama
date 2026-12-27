"use client";

import { useEffect, useState, useTransition } from "react";
import { ChevronDownIcon, ExternalLinkIcon } from "@/components/icons";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/layout/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select";
import { parseClipTime, startFromLink, youTubeIdFrom, youTubeWatchUrl, formatClipTime } from "@/lib/questions/music";
import { MUSIC_CLIP_SECONDS } from "@/lib/questions/schema";
import { ClipCheck, CLIP_TIP } from "./ClipCheck";
import { lookUpYouTubeVideo, type YouTubeVideoCheck } from "./musicActions";
import { type DraftFieldsProps, DraftInput, QuestionPart } from "../editor/QuestionPart";

const CLIP_LENGTHS = Array.from({ length: MUSIC_CLIP_SECONDS.max - MUSIC_CLIP_SECONDS.min + 1 }, (_, index) => MUSIC_CLIP_SECONDS.min + index);

/**
 * Optional, folded away: a YouTube clip the app plays from the host's controls, instead of the host
 * playing the song from YouTube themselves. Pasting a link checks the video can play in the app,
 * pre-fills the song and artist from its title, and lets the host preview the exact snippet.
 */
export function MusicClipFields({ ids, draft, update }: Readonly<Pick<DraftFieldsProps, "ids" | "draft" | "update">>) {
  const [found, setFound] = useState("");
  const [check, setCheck] = useState<YouTubeVideoCheck["status"] | null>(null);
  const [isLooking, startLooking] = useTransition();
  const videoId = youTubeIdFrom(draft.musicLink);
  const start = parseClipTime(draft.musicStart);

  // An existing question's video is checked once on opening, without touching the answers the host wrote.
  const [openedWith] = useState(videoId);
  useEffect(() => {
    if (!openedWith) return;
    let isCurrent = true;
    void lookUpYouTubeVideo(openedWith).then((video) => {
      if (!isCurrent) return;
      setCheck(video.status);
      if (video.status === "playable") setFound(video.title);
    });
    return () => {
      isCurrent = false;
    };
  }, [openedWith]);

  const changeLink = (musicLink: string) => {
    const nextId = youTubeIdFrom(musicLink);
    const linkStart = startFromLink(musicLink);
    update({ musicLink, ...(linkStart !== null ? { musicStart: formatClipTime(linkStart) } : {}) });
    if (nextId === videoId) return;
    setFound("");
    setCheck(null);
    if (!nextId) return;
    startLooking(async () => {
      const video = await lookUpYouTubeVideo(nextId);
      setCheck(video.status);
      if (video.status !== "playable") return;
      setFound(video.title);
      // Only fill what the host hasn't written.
      update({ ...(draft.song.trim() ? {} : { song: video.song }), ...(draft.artist.trim() ? {} : { artist: video.artist }) });
    });
  };

  // Open from the start only for a question that already has a clip; fixed once, as Base UI expects.
  const [startsOpen] = useState(() => !!draft.musicLink.trim());
  return (
    <Collapsible defaultOpen={startsOpen} className="group/clip grid gap-3">
      <CollapsibleTrigger className="flex cursor-pointer items-center gap-1.5 justify-self-start rounded-sm text-sm font-bold text-link outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)">
        <ChevronDownIcon aria-hidden className="size-4 transition-transform group-data-open/clip:rotate-180" />
        Play a clip from the app instead (optional)
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-3">
        <QuestionPart tone="mixed" label="YouTube clip" labelFor={`${ids}-music-link`} hint="Optional. Plays from your controls only, never on the venue screen or phones">
          <DraftInput
            id={`${ids}-music-link`}
            value={draft.musicLink}
            inputMode="url"
            placeholder="Paste the link from YouTube’s Share button"
            onValueChange={changeLink}
            aria-invalid={!!draft.musicLink.trim() && !videoId}
          />
          {!draft.musicLink.trim() && <p className="text-sm text-ink-600">{CLIP_TIP}</p>}
          {isLooking && <p className="text-sm text-ink-600">Checking the video…</p>}
          <div className="grid gap-2 min-[521px]:grid-cols-2">
            <label className="grid gap-1 text-sm font-bold">
              Starts at
              <DraftInput value={draft.musicStart} placeholder="1:23" aria-invalid={start === null} onValueChange={(musicStart) => update({ musicStart })} />
            </label>
            <div className="grid gap-1 text-sm font-bold">
              <span id={`${ids}-music-length`}>Clip length</span>
              <Select value={String(draft.musicDuration)} onValueChange={(value) => update({ musicDuration: Number(value) })}>
                <SelectTrigger aria-labelledby={`${ids}-music-length`}>
                  <SelectValue>{(value: string) => `${value} seconds`}</SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {CLIP_LENGTHS.map((seconds) => (
                    <SelectItem key={seconds} value={String(seconds)}>
                      {seconds} seconds
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {!isLooking && <ClipCheck check={check} title={found} clip={videoId && start !== null ? { videoId, start, duration: draft.musicDuration } : null} />}
          {/* YouTube couldn't be reached: the host can still check the clip there. */}
          {check === "unknown" && videoId && start !== null && (
            <a href={youTubeWatchUrl(videoId, start)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 justify-self-start text-sm font-bold text-link underline underline-offset-3">
              Check the clip on YouTube <ExternalLinkIcon aria-hidden className="size-3.5" />
            </a>
          )}
        </QuestionPart>
      </CollapsibleContent>
    </Collapsible>
  );
}
