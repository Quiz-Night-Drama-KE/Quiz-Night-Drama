import { Wordmark } from "@/components/brand/Wordmark";

/** Sign-in pages: a brand panel beside the form from 860px; just the wordmark on phones. */
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] min-[860px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] min-[860px]:grid-rows-1">
      <aside className="flex flex-col justify-between gap-10 bg-secondary border-b border-ink-200 px-5 py-4 min-[860px]:sticky min-[860px]:top-0 min-[860px]:h-dvh min-[860px]:min-h-140 min-[860px]:border-r min-[860px]:border-b-0 min-[860px]:px-[clamp(1.5rem,4vw,3.5rem)] min-[860px]:py-10">
        <Wordmark size="lg" className="self-start" />
        <div className="hidden min-[860px]:block">
          <p className="max-w-[13ch] font-display text-[clamp(2.1rem,3.6vw,3.2rem)] leading-[1.04] font-extrabold tracking-tight">
            Run better trivia nights with less prep.
          </p>
          <p className="mt-4 max-w-[36ch] text-[1.05rem] text-ink-600">
            Keep every question you have asked, fill the gaps with AI, and run the
            night from your phone.
          </p>
        </div>
        <figure
          aria-hidden
          className="m-0 hidden max-w-110 gap-4 rounded-lg border border-ink-200 bg-white px-6 py-5 shadow-raised min-[860px]:grid"
        >
          <p className="font-display text-[0.95rem] font-semibold text-ink-600">
            Round 3: Kenyan Music
          </p>
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-pink-500 font-display text-2xl font-extrabold text-indigo-700 shadow-[0_0_0_4px_var(--white),0_0_0_6px_var(--indigo-700)]">
              7
            </span>
            <p className="font-display text-[1.3rem] leading-tight font-extrabold">
              Name the duo behind the 2002 anthem “Unbwogable”.
            </p>
          </div>
          <div className="h-2 overflow-hidden rounded-pill bg-ink-100">
            <i className="block h-full w-3/4 rounded-pill bg-cyan-500" />
          </div>
          <small className="text-sm text-ink-600">
            9 of 12 teams have answered
          </small>
        </figure>
      </aside>
      <main className="grid grid-cols-[minmax(0,1fr)] content-start justify-items-center px-5 pt-8 pb-10 min-[860px]:content-center min-[860px]:py-10">
        <div className="grid w-full max-w-100 gap-5">{children}</div>
      </main>
    </div>
  );
}
