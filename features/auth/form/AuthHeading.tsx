type AuthHeadingProps = {
  title: React.ReactNode;
  /** A short line above the title, in the accent colour. */
  eyebrow?: string;
  children?: React.ReactNode;
};

export function AuthHeading({ title, eyebrow, children }: Readonly<AuthHeadingProps>) {
  return (
    <div className="grid gap-3 pb-2 [@media(max-height:700px)]:gap-2.5 [@media(max-height:700px)]:pb-0">
      {eyebrow && <p className="-mb-1 [@media(max-height:800px)]:hidden text-sm font-bold text-(--magenta-700)">{eyebrow}</p>}
      <h1 className="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em]">{title}</h1>
      {children && <p className="text-sm text-ink-600">{children}</p>}
    </div>
  );
}

export const authLinkClass = "font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2";
