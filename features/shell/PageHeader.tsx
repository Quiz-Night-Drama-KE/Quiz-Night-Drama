type PageHeaderProps = { title: string; description?: string; actions?: React.ReactNode };

export function PageHeader({ title, description, actions }: Readonly<PageHeaderProps>) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4 min-[860px]:items-end">
      <div className="grid gap-1">
        <h1 className="font-display text-[1.65rem] leading-tight font-extrabold tracking-[-0.01em] min-[860px]:text-[2rem]">
          {title}
        </h1>
        {description && <p className="max-w-[70ch] text-ink-600">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

import type { AppIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/skeleton";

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

export function ListSkeleton() {
  return (
    <div role="status" aria-busy="true" className="grid gap-4 min-[700px]:grid-cols-[repeat(auto-fill,minmax(310px,1fr))]">
      <span className="sr-only">Loading</span>
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} aria-hidden className="h-36 rounded-lg" />
      ))}
    </div>
  );
}
