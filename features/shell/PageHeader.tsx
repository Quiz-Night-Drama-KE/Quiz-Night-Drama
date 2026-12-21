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
