import type { AppIcon } from "@/components/icons";
import { TeamAvatar } from "@/components/brand/TeamAvatar";

type Teammate = { avatar: number; colour: number };

type EmptyStateProps = {
  title: string;
  icon?: AppIcon;
  /** Two team avatars either side of the icon, for empty states that start something (not errors). */
  teammates?: readonly [Teammate, Teammate];
  children: React.ReactNode;
  action?: React.ReactNode;
  /** A quiet line under the action, e.g. where this sits in setup. */
  note?: React.ReactNode;
};

/** What a list shows when it's empty: what it's for, and the one action that starts it. */
export function EmptyState({ title, icon: Icon, teammates, children, action, note }: Readonly<EmptyStateProps>) {
  return (
    <div className="grid justify-items-center gap-2 rounded-lg border-[1.5px] border-dashed border-ink-200 bg-ink-50 px-4 py-8 text-center text-ink-600">
      {Icon && (
        <div aria-hidden className="mb-1 flex items-center">
          {teammates && <TeamAvatar {...teammates[0]} className="z-0 -me-3 size-11 translate-y-1.5 -rotate-6 ring-[2.5px] ring-ink-900" />}
          <span className="relative z-10 grid size-16 place-items-center rounded-full bg-white text-indigo-700 shadow-raised">
            <Icon className="size-9" />
          </span>
          {teammates && <TeamAvatar {...teammates[1]} className="z-0 -ms-3 size-11 translate-y-1.5 rotate-6 ring-[2.5px] ring-ink-900" />}
        </div>
      )}
      <h2 className="font-display text-xl font-extrabold text-ink-900">{title}</h2>
      <p className="max-w-[45ch] text-pretty">{children}</p>
      {action && <div className="mt-2">{action}</div>}
      {note && <p className="text-sm text-ink-600">{note}</p>}
    </div>
  );
}
