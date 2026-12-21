import type { AppIcon } from "@/components/icons";

type EmptyStateProps = { title: string; icon?: AppIcon; children: React.ReactNode; action?: React.ReactNode };

/** What a list shows when it's empty: what it's for, and the one action that starts it. */
export function EmptyState({ title, icon: Icon, children, action }: Readonly<EmptyStateProps>) {
  return (
    <div className="grid justify-items-center gap-2 rounded-lg border-[1.5px] border-dashed border-ink-200 bg-ink-50 px-4 py-11 text-center text-ink-600">
      {Icon && (
        <span aria-hidden className="mb-1 grid size-16 place-items-center rounded-full bg-white text-indigo-700 shadow-raised">
          <Icon className="size-9" />
        </span>
      )}
      <h2 className="font-display text-2xl font-extrabold text-ink-900">{title}</h2>
      <p className="max-w-[60ch]">{children}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
