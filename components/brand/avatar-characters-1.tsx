import type { ReactNode } from "react";
import { Eyes, Smile } from "./avatar-parts";

const FACE = "#fff";

/** Characters 1–8, drawn on a 64×64 grid over the team colour. Index = the team's avatar number. */
export const AVATARS_1: { name: string; draw: ReactNode }[] = [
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
];
