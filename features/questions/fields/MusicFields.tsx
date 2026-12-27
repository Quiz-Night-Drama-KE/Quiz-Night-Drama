"use client";

import { useEffect, useState, useTransition } from "react";
import { ExternalLinkIcon } from "@/components/icons";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/inputs/toggle-group";
import { MUSIC_PROMPTS, parseClipTime, startFromLink, youTubeIdFrom, youTubeWatchUrl, formatClipTime } from "@/lib/questions/music";
import { MUSIC_CLIP_SECONDS } from "@/lib/questions/schema";
import type { MusicAsk } from "@/lib/questions/types";
import { ClipCheck, CLIP_TIP } from "./ClipCheck";
import { lookUpYouTubeVideo, type YouTubeVideoCheck } from "./musicActions";
import { PartFields } from "./MusicPartFields";
import { attentionFor, type DraftFieldsProps, DraftInput, QuestionPart } from "../editor/QuestionPart";

const ASK_LABELS: Record<MusicAsk, string> = { song: "The song", artist: "The artist", both: "Both (1 point each)" };
const CLIP_LENGTHS = Array.from({ length: MUSIC_CLIP_SECONDS.max - MUSIC_CLIP_SECONDS.min + 1 }, (_, index) => MUSIC_CLIP_SECONDS.min + index);
const PILL =
  "min-h-8 rounded-pill border-[1.5px] border-ink-200 bg-white px-3 text-ink-900 hover:bg-white hover:text-ink-900 data-pressed:border-indigo-700 data-pressed:bg-indigo-50 data-pressed:text-indigo-700";

/**
 * A music question: the YouTube clip the host plays from their own device (never the venue screen or
 * phones), the snippet teams hear, what they name and the accepted answers. Pasting a link checks the
 * video can play in the app and pre-fills the song and artist from its title.
 */
export function MusicFields({ ids, draft, update, attention }: Readonly<DraftFieldsProps>) {
  const [found, setFound] = useState("");
  const [check, setCheck] = useState<YouTubeVideoCheck["status"] | null>(null);
  const [isLooking, startLooking] = useTransition();
  const videoId = youTubeIdFrom(draft.musicLink);
  const start = parseClipTime(draft.musicStart);
  const answerNote = attentionFor(ids, attention, "correct");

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

  const changeAsk = (musicAsk: MusicAsk) => {
    // Keep the host's own wording; swap the prompt only while it's still one of ours.
    const isOurPrompt = !draft.text.trim() || Object.values(MUSIC_PROMPTS).includes(draft.text.trim());
    update({ musicAsk, ...(isOurPrompt ? { text: MUSIC_PROMPTS[musicAsk] } : {}) });
  };

  return (
    <>
      <QuestionPart tone="mixed" label="YouTube clip" labelFor={`${ids}-music-link`} hint="Plays from the host’s device only, never on the venue screen or phones">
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

      <QuestionPart tone="mixed" label="Teams name">
        <ToggleGroup
          aria-label="Teams name"
          value={[draft.musicAsk]}
          onValueChange={(values: string[]) => {
            const ask = values.at(-1) as MusicAsk | undefined;
            if (ask) changeAsk(ask);
          }}
          className="flex-wrap gap-1.5"
        >
          {(Object.keys(ASK_LABELS) as MusicAsk[]).map((ask) => (
            <ToggleGroupItem key={ask} value={ask} size="sm" className={PILL}>
              {ASK_LABELS[ask]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </QuestionPart>

      {draft.musicAsk !== "artist" && (
        <PartFields
          ids={ids}
          name="song"
          label="Song title"
          placeholder="e.g. Unbwogable"
          answer={draft.song}
          alts={draft.songAlts}
          onAnswer={(song) => update({ song })}
          onAlts={(songAlts) => update({ songAlts })}
          attention={answerNote}
        />
      )}
      {draft.musicAsk !== "song" && (
        <PartFields
          ids={ids}
          name="artist"
          label="Artist"
          placeholder="e.g. Gidi Gidi Maji Maji"
          answer={draft.artist}
          alts={draft.artistAlts}
          onAnswer={(artist) => update({ artist })}
          onAlts={(artistAlts) => update({ artistAlts })}
        />
      )}
    </>
  );
}
