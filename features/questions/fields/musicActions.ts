"use server";

import { z } from "zod";
import { getHost } from "@/lib/auth/host";
import { guessSongAndArtist } from "@/lib/questions/music";
import { YOUTUBE_ID } from "@/lib/questions/schema";

const oEmbed = z.object({ title: z.string(), author_name: z.string().optional() });

export type YouTubeVideoCheck =
  | { status: "playable"; title: string; song: string; artist: string }
  | { status: "blocked" | "missing" | "unknown" };

export async function lookUpYouTubeVideo(videoId: string): Promise<YouTubeVideoCheck> {
  if (!YOUTUBE_ID.test(videoId) || !(await getHost())) return { status: "unknown" };
  try {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    // fact: YouTube oEmbed answers 401 for private or non-embeddable videos, 400 or 404 for missing ones.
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
