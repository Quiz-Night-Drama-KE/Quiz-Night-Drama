import type { AppIcon } from "@/components/icons";
import { QuizDoodle } from "@/components/brand/QuizDoodle";
import { TeamAvatar } from "@/components/brand/TeamAvatar";

type Teammate = { avatar: number; colour: number };

type EmptyStateProps = {
  title: string;
  icon?: AppIcon;
  /** Two teams fanned either side of the icon, as cards, for empty states that start something (not errors). */
  teammates?: readonly [Teammate, Teammate];
  children: React.ReactNode;
  action?: React.ReactNode;
  /** A quiet line under the action, e.g. where this sits in setup. */
  note?: React.ReactNode;
};

const CARD = "grid size-20 place-items-center rounded-2xl border-2 border-ink-900 bg-white shadow-[0_4px_0_var(--ink-900)]";

/**
 * What a list shows when it's empty: what it's for, and the one action that starts it. Empty states that start
 * something get a little scene: the icon on a card between two team cards, with a few pastel doodles around.
 */
export function EmptyState({ title, icon: Icon, teammates, children, action, note }: Readonly<EmptyStateProps>) {
  return (
    <div className="relative grid justify-items-center gap-2 overflow-hidden rounded-3xl border-2 border-dashed border-ink-200 bg-white px-4 py-10 text-center text-ink-600">
      {teammates && (
        <div aria-hidden className="pointer-events-none absolute inset-0 text-ink-900 max-[599px]:hidden">
          <QuizDoodle name="question" fill="var(--indigo-100)" className="absolute top-[14%] left-[18%] w-12 -rotate-12" />
          <QuizDoodle name="star" fill="var(--butter-200)" className="absolute top-[12%] right-[20%] w-10 rotate-12" />
          <QuizDoodle name="mic" fill="var(--mint-200)" className="absolute bottom-[18%] left-[14%] w-10 -rotate-6" />
          <QuizDoodle name="trophy" fill="var(--pink-200)" className="absolute right-[15%] bottom-[20%] w-12 rotate-6" />
        </div>
      )}
      {Icon && (
        <div aria-hidden className="relative mb-3 flex items-end">
          {teammates && (
            <span className={`${CARD} z-0 -me-4 translate-y-2 -rotate-8`}>
              <TeamAvatar {...teammates[0]} className="size-12 ring-2 ring-ink-900" />
            </span>
          )}
          <span className={`${CARD} relative z-10 -translate-y-1 text-indigo-700`}>
            <Icon className="size-10" />
          </span>
          {teammates && (
            <span className={`${CARD} z-0 -ms-4 translate-y-2 rotate-8`}>
              <TeamAvatar {...teammates[1]} className="size-12 ring-2 ring-ink-900" />
            </span>
          )}
        </div>
      )}
      <h2 className="relative font-display text-2xl font-extrabold text-ink-900">{title}</h2>
      <p className="relative max-w-[45ch] text-pretty">{children}</p>
      {action && <div className="relative mt-2">{action}</div>}
      {note && <p className="relative text-sm text-ink-600">{note}</p>}
    </div>
  );
}
