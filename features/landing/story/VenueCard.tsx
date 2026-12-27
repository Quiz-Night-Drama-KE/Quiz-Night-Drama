import { TeamAvatar } from "@/components/brand/TeamAvatar";

const ANSWERS = [
  { text: "Mercury", colour: "bg-indigo-100", isRight: true },
  { text: "Jupiter", colour: "bg-pink-200", isRight: false },
  { text: "Earth", colour: "bg-mint-200", isRight: false },
  { text: "Saturn", colour: "bg-butter-200", isRight: false },
];

/**
 * A sample of the venue screen for the hosts' section: a question, four answers, the timer and the teams that
 * answered. LandingMotion swings it in and lights the right answer. Decorative: the section's text says the same.
 */
export function VenueCard() {
  return (
    <div aria-hidden data-venue-card className="w-full max-w-[28rem] rotate-3 rounded-[1.75rem] border-[3px] border-ink-900 bg-ink-900 p-6 text-white shadow-[0_10px_0_var(--magenta-700)] min-[480px]:p-7">
      <div className="flex items-center justify-between gap-3 text-sm font-semibold text-indigo-100">
        <span>Round 3, General knowledge</span>
        <span className="rounded-pill bg-butter-200 px-2.5 py-0.5 text-ink-900 tabular-nums">0:17</span>
      </div>
      <p className="my-5 font-display text-[clamp(1.5rem,3vw,1.9rem)] leading-tight font-extrabold">Which planet has the shortest day?</p>
      <ul className="grid grid-cols-2 gap-2.5 font-bold text-ink-900">
        {ANSWERS.map((answer) => (
          <li
            key={answer.text}
            data-venue-answer={answer.isRight ? "right" : undefined}
            className={`rounded-xl border-[3px] border-transparent px-4 py-3 ${answer.colour}`}
          >
            {answer.text}
          </li>
        ))}
      </ul>
      <div className="mt-5 flex items-center gap-3 text-sm font-semibold text-indigo-100">
        <span className="flex">
          {[
            { avatar: 1, colour: 1 },
            { avatar: 4, colour: 4 },
            { avatar: 3, colour: 3 },
          ].map((team) => (
            <TeamAvatar key={team.avatar} {...team} className="-mr-2.5 size-9 ring-[3px] ring-ink-900" />
          ))}
        </span>
        <span className="ml-2">12 teams answered</span>
      </div>
    </div>
  );
}
