"use server";

import { z } from "zod";
import { getHost } from "@/lib/auth/host";
import { guessSongAndArtist } from "@/lib/questions/music";
import { YOUTUBE_ID } from "@/lib/questions/schema";

const oEmbed = z.object({ title: z.string(), author_name: z.string().optional() });

/**
 * What YouTube says about a video:
 * - playable: it can play inside the app; its title pre-fills the song and artist.
 * - blocked: its owner only lets it play on YouTube itself (common for official music videos), or it's private.
 * - missing: there's no such video, or it was removed.
 * - unknown: YouTube couldn't be reached, so nothing is said.
 */
export type YouTubeVideoCheck =
  | { status: "playable"; title: string; song: string; artist: string }
  | { status: "blocked" | "missing" | "unknown" };

/** Asks YouTube's oEmbed endpoint (public, no API key, no AI) whether a video can play in the app, and its title. */
export async function lookUpYouTubeVideo(videoId: string): Promise<YouTubeVideoCheck> {
  if (!YOUTUBE_ID.test(videoId) || !(await getHost())) return { status: "unknown" };
  try {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    // YouTube answers 401 for videos that can't be embedded (or are private), 400/404 for ones that don't exist.
    if (response.status === 401 || response.status === 403) return { status: "blocked" };
    if (response.status === 400 || response.status === 404) return { status: "missing" };
    if (!response.ok) return { status: "unknown" };
    const parsed = oEmbed.safeParse(await response.json());
    if (!parsed.success) return { status: "unknown" };
    return { status: "playable", title: parsed.data.title, ...guessSongAndArtist(parsed.data.title, parsed.data.author_name) };
  } catch {
    return { status: "unknown" };
  }
}
