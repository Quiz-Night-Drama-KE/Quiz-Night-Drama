import { cn } from "@/lib/utils";
import { AVATARS } from "./avatar-characters";

/**
 * The 8 team colours, from the brand palette. Characters are white with dark features, so they read on every colour.
 * Teams get one at random with an avatar (never the same pair twice in a game).
 */
export const TEAM_COLOURS = [
  { name: "pink", fill: "var(--pink-500)" },
  { name: "mint", fill: "var(--mint-400)" },
  { name: "butter", fill: "var(--butter-400)" },
  { name: "cyan", fill: "var(--cyan-500)" },
  { name: "magenta", fill: "var(--magenta-700)" },
  { name: "indigo", fill: "var(--indigo-700)" },
  { name: "red", fill: "var(--red-700)" },
  { name: "green", fill: "var(--mint-700)" },
] as const;

export const AVATAR_COUNT = AVATARS.length;

/** A team colour's fill; out-of-range numbers wrap round. */
export function teamColourFill(colour = 0): string {
  return TEAM_COLOURS[((colour % TEAM_COLOURS.length) + TEAM_COLOURS.length) % TEAM_COLOURS.length].fill;
}

type TeamAvatarProps = {
  /** 0–14; out-of-range numbers wrap round. */
  avatar?: number;
  /** 0–7; out-of-range numbers wrap round. */
  colour?: number;
  className?: string;
};

/** A team's avatar: one of 15 characters on one of 8 colours. Decorative: the team name says who it is. */
export function TeamAvatar({ avatar = 0, colour = 0, className }: Readonly<TeamAvatarProps>) {
  const character = AVATARS[((avatar % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT];
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      data-avatar={character.name}
      className={cn("size-10 shrink-0 rounded-full", className)}
      style={{ color: "var(--indigo-800)", background: teamColourFill(colour) }}
    >
      {character.draw}
    </svg>
  );
}
