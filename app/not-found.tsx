import Link from "next/link";
import { NotFoundIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";

/** A link to something that doesn't exist, or a quiz night that was deleted. */
export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-[60ch] content-center justify-items-center gap-3 px-4 text-center">
      <span aria-hidden className="grid size-16 place-items-center rounded-full bg-indigo-50 text-indigo-700">
        <NotFoundIcon className="size-9" />
      </span>
      <h1 className="font-display text-2xl font-extrabold">We can’t find that page</h1>
      <p className="text-ink-600">The link may be old, or the quiz night may have been deleted. Teams joining a game can enter the PIN instead.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Link href="/" className={buttonVariants()}>
          Go to the start
        </Link>
        <Link href="/join" className={buttonVariants({ variant: "outline" })}>
          Join a game
        </Link>
      </div>
    </main>
  );
}
