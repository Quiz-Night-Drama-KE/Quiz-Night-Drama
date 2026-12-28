"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ErrorStateIcon } from "@/components/icons";
import { Button, buttonVariants } from "@/components/ui/button";

type ErrorStateProps = {
  error: unknown;
  retry: () => void;
  title?: string;
  message: string;
  home?: { href: string; label: string };
};

export function ErrorState({ error, retry, title = "Something went wrong", message, home }: Readonly<ErrorStateProps>) {
  useEffect(() => {
    console.error("Page error", error);
  }, [error]);
  const digest = typeof error === "object" && error && "digest" in error ? String((error as { digest?: unknown }).digest ?? "") : "";
  return (
    <div role="alert" className="mx-auto grid max-w-[60ch] justify-items-center gap-3 px-4 py-14 text-center">
      <span aria-hidden className="grid size-16 place-items-center rounded-full bg-danger-bg text-danger">
        <ErrorStateIcon className="size-9" />
      </span>
      <h1 className="font-display text-2xl font-extrabold">{title}</h1>
      <p className="text-ink-600">{message}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button onClick={() => retry()}>Try again</Button>
        {home && (
          <Link href={home.href} className={buttonVariants({ variant: "outline" })}>
            {home.label}
          </Link>
        )}
      </div>
      {digest && <p className="text-xs text-ink-600">Error reference: {digest}</p>}
    </div>
  );
}
