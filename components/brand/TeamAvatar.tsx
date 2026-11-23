import { cn } from "@/lib/utils";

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

const FACE = "#fff";

/** Two dot eyes and a small smile, shared by most characters. cx is the gap from the centre. */
function Eyes({ y = 34, gap = 8, size = 3.2 }: Readonly<{ y?: number; gap?: number; size?: number }>) {
  return (
    <>
      <circle cx={32 - gap} cy={y} r={size} fill="currentColor" />
      <circle cx={32 + gap} cy={y} r={size} fill="currentColor" />
    </>
  );
}
function Smile({ y = 42, width = 6 }: Readonly<{ y?: number; width?: number }>) {
  return <path d={`M${32 - width} ${y} q${width} ${width * 0.8} ${width * 2} 0`} fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />;
}

/** 15 characters, drawn on a 64×64 grid over the team colour. Index = the team's avatar number. */
const AVATARS: { name: string; draw: React.ReactNode }[] = [
  {
    name: "Cat",
    draw: (
      <>
        <path d="M14 20 L20 8 L28 18 L36 18 L44 8 L50 20 Q54 30 52 40 Q48 54 32 54 Q16 54 12 40 Q10 30 14 20Z" fill={FACE} />
        <Eyes y={33} />
        <path d="M29 39 L35 39 L32 42Z" fill="currentColor" />
        <path d="M14 38 L6 36 M14 42 L6 44 M50 38 L58 36 M50 42 L58 44" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Owl",
    draw: (
      <>
        <path d="M12 18 L22 22 Q32 16 42 22 L52 18 L50 40 Q46 56 32 56 Q18 56 14 40Z" fill={FACE} />
        <circle cx={23} cy={32} r={8} fill="none" stroke="currentColor" strokeWidth={2.6} />
        <circle cx={41} cy={32} r={8} fill="none" stroke="currentColor" strokeWidth={2.6} />
        <Eyes y={32} gap={9} size={3.4} />
        <path d="M28 40 L36 40 L32 47Z" fill="currentColor" />
      </>
    ),
  },
  {
    name: "Fox",
    draw: (
      <>
        <path d="M10 12 L24 22 L40 22 L54 12 L50 34 L32 54 L14 34Z" fill={FACE} />
        <Eyes y={32} gap={9} />
        <circle cx={32} cy={46} r={3.4} fill="currentColor" />
      </>
    ),
  },
  {
    name: "Bear",
    draw: (
      <>
        <circle cx={17} cy={17} r={7} fill={FACE} />
        <circle cx={47} cy={17} r={7} fill={FACE} />
        <circle cx={32} cy={35} r={20} fill={FACE} />
        <Eyes y={31} />
        <ellipse cx={32} cy={42} rx={7} ry={5} fill="none" stroke="currentColor" strokeWidth={2.4} />
        <circle cx={32} cy={40} r={2.2} fill="currentColor" />
      </>
    ),
  },
  {
    name: "Frog",
    draw: (
      <>
        <circle cx={20} cy={20} r={9} fill={FACE} />
        <circle cx={44} cy={20} r={9} fill={FACE} />
        <ellipse cx={32} cy={38} rx={22} ry={16} fill={FACE} />
        <Eyes y={20} gap={12} size={4} />
        <path d="M18 40 Q32 52 46 40" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Robot",
    draw: (
      <>
        <path d="M32 8 L32 16" stroke={FACE} strokeWidth={3} />
        <circle cx={32} cy={8} r={3.5} fill={FACE} />
        <rect x={13} y={16} width={38} height={34} rx={7} fill={FACE} />
        <rect x={20} y={25} width={8} height={8} rx={2} fill="currentColor" />
        <rect x={36} y={25} width={8} height={8} rx={2} fill="currentColor" />
        <path d="M22 41 H42" stroke="currentColor" strokeWidth={3} strokeDasharray="3 2.5" />
        <rect x={8} y={27} width={5} height={12} rx={2} fill={FACE} />
        <rect x={51} y={27} width={5} height={12} rx={2} fill={FACE} />
      </>
    ),
  },
  {
    name: "Alien",
    draw: (
      <>
        <path d="M22 14 L18 6 M42 14 L46 6" stroke={FACE} strokeWidth={2.6} strokeLinecap="round" />
        <circle cx={18} cy={6} r={2.6} fill={FACE} />
        <circle cx={46} cy={6} r={2.6} fill={FACE} />
        <path d="M32 12 Q54 12 52 32 Q50 50 32 56 Q14 50 12 32 Q10 12 32 12Z" fill={FACE} />
        <ellipse cx={23} cy={32} rx={6} ry={4} transform="rotate(20 23 32)" fill="currentColor" />
        <ellipse cx={41} cy={32} rx={6} ry={4} transform="rotate(-20 41 32)" fill="currentColor" />
        <path d="M29 45 H35" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Penguin",
    draw: (
      <>
        <ellipse cx={32} cy={36} rx={20} ry={20} fill="currentColor" />
        <path d="M32 20 Q46 20 46 36 Q46 52 32 52 Q18 52 18 36 Q18 20 32 20Z" fill={FACE} />
        <Eyes y={32} gap={6} size={2.8} />
        <path d="M27 38 L37 38 L32 44Z" fill="var(--butter-400)" stroke="currentColor" strokeWidth={1.2} strokeLinejoin="round" />
      </>
    ),
  },
  {
    name: "Lion",
    draw: (
      <>
        <circle cx={32} cy={33} r={23} fill="none" stroke={FACE} strokeWidth={5} strokeDasharray="6 4" />
        <circle cx={32} cy={33} r={16} fill={FACE} />
        <Eyes y={30} gap={6} size={2.8} />
        <path d="M29 36 L35 36 L32 39Z" fill="currentColor" />
        <Smile y={41} width={4} />
      </>
    ),
  },
  {
    name: "Ghost",
    draw: (
      <>
        <path d="M14 30 Q14 10 32 10 Q50 10 50 30 L50 54 L44 49 L38 54 L32 49 L26 54 L20 49 L14 54Z" fill={FACE} />
        <ellipse cx={25} cy={29} rx={3.4} ry={4.6} fill="currentColor" />
        <ellipse cx={39} cy={29} rx={3.4} ry={4.6} fill="currentColor" />
        <ellipse cx={32} cy={40} rx={3.6} ry={4.4} fill="currentColor" />
      </>
    ),
  },
  {
    name: "Monster",
    draw: (
      <>
        <path d="M14 18 L18 8 L24 16 M50 18 L46 8 L40 16" fill={FACE} stroke={FACE} strokeWidth={2} strokeLinejoin="round" />
        <rect x={12} y={14} width={40} height={40} rx={14} fill={FACE} />
        <circle cx={32} cy={30} r={8} fill="none" stroke="currentColor" strokeWidth={2.6} />
        <circle cx={32} cy={30} r={3.6} fill="currentColor" />
        <path d="M20 44 H44 M24 44 L26 48 L28 44 M36 44 L38 48 L40 44" stroke="currentColor" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" fill="none" />
      </>
    ),
  },
  {
    name: "Octopus",
    draw: (
      <>
        <path d="M14 32 Q14 10 32 10 Q50 10 50 32 Q50 38 46 40 Q52 48 54 54 Q46 52 42 44 Q40 52 34 56 Q34 48 32 44 Q30 48 30 56 Q24 52 22 44 Q18 52 10 54 Q12 48 18 40 Q14 38 14 32Z" fill={FACE} />
        <Eyes y={28} gap={7} />
        <Smile y={34} width={4} />
      </>
    ),
  },
  {
    name: "Bunny",
    draw: (
      <>
        <ellipse cx={23} cy={14} rx={5} ry={12} fill={FACE} />
        <ellipse cx={41} cy={14} rx={5} ry={12} fill={FACE} />
        <circle cx={32} cy={38} r={18} fill={FACE} />
        <Eyes y={35} gap={7} />
        <path d="M30 41 L34 41 L32 43.5Z" fill="currentColor" />
        <path d="M32 43.5 L32 47 M32 47 Q29 49 27 47 M32 47 Q35 49 37 47" stroke="currentColor" strokeWidth={2} strokeLinecap="round" fill="none" />
      </>
    ),
  },
  {
    name: "Chick",
    draw: (
      <>
        <path d="M30 12 Q28 6 32 4 M32 12 Q34 6 38 6" stroke={FACE} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        <circle cx={32} cy={34} r={21} fill={FACE} />
        <Eyes y={30} gap={8} />
        <path d="M26 37 L38 37 L32 44Z" fill="var(--butter-400)" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
        <path d="M14 38 Q10 44 16 48 M50 38 Q54 44 48 48" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      </>
    ),
  },
  {
    name: "Panda",
    draw: (
      <>
        <circle cx={16} cy={16} r={7} fill="currentColor" />
        <circle cx={48} cy={16} r={7} fill="currentColor" />
        <circle cx={32} cy={35} r={21} fill={FACE} />
        <ellipse cx={23} cy={33} rx={6} ry={7.5} transform="rotate(-25 23 33)" fill="currentColor" />
        <ellipse cx={41} cy={33} rx={6} ry={7.5} transform="rotate(25 41 33)" fill="currentColor" />
        <circle cx={24} cy={32} r={2} fill={FACE} />
        <circle cx={40} cy={32} r={2} fill={FACE} />
        <ellipse cx={32} cy={42} rx={3.4} ry={2.4} fill="currentColor" />
        <Smile y={46} width={3} />
      </>
    ),
  },
];

export const AVATAR_COUNT = AVATARS.length;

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
  const tone = TEAM_COLOURS[((colour % TEAM_COLOURS.length) + TEAM_COLOURS.length) % TEAM_COLOURS.length];
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      data-avatar={character.name}
      className={cn("size-10 shrink-0 rounded-full", className)}
      style={{ color: "var(--indigo-800)", background: tone.fill }}
    >
      {character.draw}
    </svg>
  );
}
