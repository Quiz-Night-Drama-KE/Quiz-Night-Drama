import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { AuthCrowd } from "@/features/auth/form/AuthCrowd";

/** Sign-in pages: the wordmark, then the form on a card with a crowd of team avatars peeking over it. */
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-secondary">
      <header className="px-5 py-3 min-[860px]:px-8 [@media(max-height:700px)]:py-2">
        <Link href="/" aria-label="Quiz Night Drama, home" className="inline-flex rounded-sm">
          <Wordmark size="lg" />
        </Link>
      </header>
      <main className="grid grid-cols-[minmax(0,1fr)] content-start justify-items-center px-3 pt-1 pb-8 min-[380px]:px-4 [@media(max-height:800px)]:pb-3 min-[860px]:content-center min-[860px]:py-8">
        <div className="w-full max-w-110">
          <AuthCrowd />
          <div className="relative grid gap-4 rounded-3xl border-[3px] border-ink-900 bg-white p-4 min-[380px]:p-6 shadow-[0_6px_0_var(--ink-900)] min-[480px]:p-8 [@media(max-height:800px)]:gap-3 [@media(max-height:800px)]:p-5">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
