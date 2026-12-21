/** A short instruction pill on the venue screen. */
export function Hint({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <p className="w-fit rounded-pill bg-(--color-screen-surface) px-4 py-1.5 text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] font-bold text-(--color-screen-muted)">
      {children}
    </p>
  );
}
