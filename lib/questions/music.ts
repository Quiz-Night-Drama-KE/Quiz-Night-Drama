import { YOUTUBE_ID } from "./schema";
import type { MusicAsk, MusicQuestion } from "./types";

export const MUSIC_PROMPTS: Record<MusicAsk, string> = {
  song: "Name the song",
  artist: "Who sang this?",
  both: "Name the song and the artist",
};

export const DEFAULT_CLIP_SECONDS = 8;

export function musicAsk(question: Pick<MusicQuestion, "song" | "artist">): MusicAsk {
  if (question.song && question.artist) return "both";
  return question.artist ? "artist" : "song";
}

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

export function startFromLink(input: string): number | null {
  try {
    const url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
    const t = url.searchParams.get("t") ?? url.searchParams.get("start");
    return t === null ? null : parseClipTime(t);
  } catch {
    return null;
  }
}

export function parseClipTime(input: string): number | null {
  const value = input.trim().toLowerCase();
  if (!value) return null;
  if (/^\d+s?$/.test(value)) return Number.parseInt(value, 10);
  if (/^\d+(:\d{1,2}){1,2}$/.test(value)) return value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  const units = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (units && (units[1] || units[2] || units[3])) return Number(units[1] ?? 0) * 3600 + Number(units[2] ?? 0) * 60 + Number(units[3] ?? 0);
  return null;
}

export function formatClipTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return minutes >= 60 ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}

export const youTubeWatchUrl = (videoId: string, start: number) => `https://www.youtube.com/watch?v=${videoId}&t=${start}s`;

const TITLE_NOISE = /\s*[([](?:official|lyric|lyrics|audio|video|music video|hd|hq|4k|visuali[sz]er|live|remaster(?:ed)?)[^)\]]*[)\]]\s*/gi;

export function guessSongAndArtist(title: string, channel = ""): { song: string; artist: string } {
  const cleaned = title.replace(TITLE_NOISE, " ").replace(/\s+/g, " ").trim();
  const split = cleaned.match(/^(.+?)\s+[-–—|]\s+(.+)$/);
  if (split) return { artist: split[1].trim(), song: split[2].replace(/^["“]|["”]$/g, "").trim() };
  const artist = channel.replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim();
  return { song: cleaned, artist };
}

export function maxPointsOf(question: { type: string; song?: unknown; artist?: unknown } | null | undefined): number {
  return question?.type === "music" ? (question.song ? 1 : 0) + (question.artist ? 1 : 0) : 1;
}

export function clipEmbedUrl({ videoId, start, duration }: Readonly<{ videoId: string; start: number; duration: number }>, isPlaying: boolean): string {
  const params = new URLSearchParams({ start: String(start), end: String(start + duration), rel: "0", playsinline: "1", autoplay: isPlaying ? "1" : "0" });
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
}
