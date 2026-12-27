import { YOUTUBE_ID } from "./schema";
import type { MusicAsk, MusicQuestion } from "./types";

/** The question teams see for each kind of music question; the host can reword it. */
export const MUSIC_PROMPTS: Record<MusicAsk, string> = {
  song: "Name the song",
  artist: "Who sang this?",
  both: "Name the song and the artist",
};

export const DEFAULT_CLIP_SECONDS = 8;

/** Which parts a music question asks for. */
export function musicAsk(question: Pick<MusicQuestion, "song" | "artist">): MusicAsk {
  if (question.song && question.artist) return "both";
  return question.artist ? "artist" : "song";
}

/**
 * The video id from anything a host might paste: a watch, share, Shorts, embed or music.youtube.com
 * link, or a bare id. Null when it isn't a YouTube video.
 */
export function youTubeIdFrom(input: string): string | null {
  const value = input.trim();
  if (YOUTUBE_ID.test(value)) return value;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.split("/")[1] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/)?.[1] ?? null;
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

/** A start time from a link's t= / start= (e.g. "83", "83s", "1m23s"), or null. */
export function startFromLink(input: string): number | null {
  try {
    const url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
    const t = url.searchParams.get("t") ?? url.searchParams.get("start");
    return t === null ? null : parseClipTime(t);
  } catch {
    return null;
  }
}

/** Seconds from "83", "83s", "1:23", "1:02:03" or "1m23s"; null when it isn't a time. */
export function parseClipTime(input: string): number | null {
  const value = input.trim().toLowerCase();
  if (!value) return null;
  if (/^\d+s?$/.test(value)) return Number.parseInt(value, 10);
  if (/^\d+(:\d{1,2}){1,2}$/.test(value)) return value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  const units = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (units && (units[1] || units[2] || units[3])) return Number(units[1] ?? 0) * 3600 + Number(units[2] ?? 0) * 60 + Number(units[3] ?? 0);
  return null;
}

/** "1:23" for 83 seconds. */
export function formatClipTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

/** The video on YouTube at the clip's start, for the host to check it. */
export const youTubeWatchUrl = (videoId: string, start: number) => `https://www.youtube.com/watch?v=${videoId}&t=${start}s`;

/** Words in a video title that aren't part of the song's name. */
const TITLE_NOISE = /\s*[([](?:official|lyric|lyrics|audio|video|music video|hd|hq|4k|visuali[sz]er|live|remaster(?:ed)?)[^)\]]*[)\]]\s*/gi;

/**
 * A best guess at the song and artist from a YouTube title like "Gidi Gidi Maji Maji – Unbwogable
 * (Official Video)", falling back to the channel name for the artist. The host checks it.
 */
export function guessSongAndArtist(title: string, channel = ""): { song: string; artist: string } {
  const cleaned = title.replace(TITLE_NOISE, " ").replace(/\s+/g, " ").trim();
  const split = cleaned.match(/^(.+?)\s+[-–—|]\s+(.+)$/);
  if (split) return { artist: split[1].trim(), song: split[2].replace(/^["“]|["”]$/g, "").trim() };
  const artist = channel.replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim();
  return { song: cleaned, artist };
}

/** What any question is worth: 1, or 1 per part a music question asks for. Same rule as private.question_max_points. */
export function maxPointsOf(question: { type: string; song?: unknown; artist?: unknown } | null | undefined): number {
  return question?.type === "music" ? (question.song ? 1 : 0) + (question.artist ? 1 : 0) : 1;
}

/**
 * The privacy-friendly YouTube player for exactly the clip: from `start`, stopping after `duration` seconds.
 * Autoplay only when a click starts it, which lets browsers play it with sound.
 */
export function clipEmbedUrl({ videoId, start, duration }: Readonly<{ videoId: string; start: number; duration: number }>, isPlaying: boolean): string {
  const params = new URLSearchParams({ start: String(start), end: String(start + duration), rel: "0", playsinline: "1", autoplay: isPlaying ? "1" : "0" });
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
}
