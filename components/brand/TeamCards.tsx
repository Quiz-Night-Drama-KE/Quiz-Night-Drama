import { cn } from "@/lib/utils";
import { TeamAvatar } from "./TeamAvatar";

/** Sample teams, each named for its mascot. */
const TEAMS = [
  { name: "Know-It-Owls", avatar: 1, colour: 1, tilt: -7, lift: "0.75rem" },
  { name: "Frog Squad", avatar: 4, colour: 4, tilt: 0, lift: "-1rem" },
  { name: "Quizzly Bears", avatar: 3, colour: 3, tilt: 7, lift: "0.75rem" },
];

/**
 * Three teams that just joined, as cards in a fanned hand. They overlap only at their edges,
 * so every mascot and name shows. On the landing page, LandingMotion deals them in and tilts them toward the pointer. Decorative.
 */
export function TeamCards({ className }: Readonly<{ className?: string }>) {
  return (
    <ul aria-hidden className={cn("flex items-center justify-center", className)}>
      {TEAMS.map((team, index) => (
        <li
          key={team.name}
          data-hero-card
          className="-mx-3 w-[12.5rem] shrink-0"
          style={{ zIndex: index === 1 ? 2 : 1, rotate: `${team.tilt}deg`, translate: `0 ${team.lift}` }}
        >
          <div className="grid justify-items-center gap-3 rounded-[1.6rem] border-2 border-ink-900 bg-white px-4 py-6 text-center shadow-[0_8px_0_var(--ink-900)]">
            <TeamAvatar avatar={team.avatar} colour={team.colour} className="size-24 border-[3px] border-ink-900" />
            <p className="font-display text-xl leading-tight font-extrabold text-ink-900">{team.name}</p>
            <p className="text-sm text-ink-600">Joined the quiz</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
