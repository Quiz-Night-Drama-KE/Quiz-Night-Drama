"use server";

import { z } from "zod";
import { getHost } from "@/lib/auth/host";
import { guessSongAndArtist } from "@/lib/questions/music";
import { YOUTUBE_ID } from "@/lib/questions/schema";

const oEmbed = z.object({ title: z.string(), author_name: z.string().optional() });

/**
 * Reads a YouTube video's public title (YouTube's oEmbed endpoint, no API key, no AI) to pre-fill
 * the song and artist. Null when the video is private, removed or can't be reached.
 */
export async function lookUpYouTubeVideo(videoId: string): Promise<{ title: string; song: string; artist: string } | null> {
  if (!YOUTUBE_ID.test(videoId) || !(await getHost())) return null;
  try {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const parsed = oEmbed.safeParse(await response.json());
    if (!parsed.success) return null;
    return { title: parsed.data.title, ...guessSongAndArtist(parsed.data.title, parsed.data.author_name) };
  } catch {
    return null;
  }
}
