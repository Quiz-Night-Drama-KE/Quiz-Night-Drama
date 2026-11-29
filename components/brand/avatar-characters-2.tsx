import type { ReactNode } from "react";
import { Eyes, Smile } from "./avatar-parts";

const FACE = "#fff";

/** Characters 9–15, drawn on a 64×64 grid over the team colour. Index = the team's avatar number. */
export const AVATARS_2: { name: string; draw: ReactNode }[] = [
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
