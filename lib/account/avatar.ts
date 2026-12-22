import { AVATAR_COUNT, TEAM_COLOURS } from "@/components/brand/TeamAvatar";

/** The same team avatar for a person every time, picked from their id: on the Team page and in Account settings. */
export function avatarFor(userId: string): { avatar: number; colour: number } {
  let hash = 0;
  for (const character of userId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return { avatar: hash % AVATAR_COUNT, colour: Math.floor(hash / AVATAR_COUNT) % TEAM_COLOURS.length };
}
