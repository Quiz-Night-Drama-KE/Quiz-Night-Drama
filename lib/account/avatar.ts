import { AVATAR_COUNT, TEAM_COLOURS } from "@/components/brand/TeamAvatar";

export function avatarFor(userId: string): { avatar: number; colour: number } {
  let hash = 0;
  for (const character of userId) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return { avatar: hash % AVATAR_COUNT, colour: Math.floor(hash / AVATAR_COUNT) % TEAM_COLOURS.length };
}
