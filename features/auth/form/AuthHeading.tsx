type AuthHeadingProps = { title: string; children?: React.ReactNode };

export function AuthHeading({ title, children }: Readonly<AuthHeadingProps>) {
  return (
    <div className="grid gap-1.5">
      <h1 className="font-display text-[2rem] leading-tight font-extrabold tracking-[-0.02em]">{title}</h1>
      {children && <p className="text-ink-600">{children}</p>}
    </div>
  );
}

export const authLinkClass = "font-bold text-link underline decoration-indigo-200 underline-offset-3 hover:decoration-2";
