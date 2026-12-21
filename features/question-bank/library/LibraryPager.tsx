import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import type { BankFilters } from "@/lib/bank/filters";
import { cn } from "@/lib/utils";
import { libraryHref } from "../libraryData/libraryParams";

function PagerLink({ href, isDisabled, rel, children }: Readonly<{ href: string; isDisabled: boolean; rel: string; children: React.ReactNode }>) {
  if (isDisabled) {
    return (
      <span aria-disabled className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-45")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} rel={rel} className={buttonVariants({ variant: "outline", size: "sm" })}>
      {children}
    </Link>
  );
}

type Props = { filters: BankFilters; page: number; pageCount: number; pageSize: number; total: number };

/** Previous and next links through the filtered questions, as real links so each page has an address. */
export function LibraryPager({ filters, page, pageCount, pageSize, total }: Readonly<Props>) {
  if (pageCount <= 1) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  return (
    <nav aria-label="Pages of questions" className="mt-4 flex flex-wrap items-center justify-between gap-4">
      <span className="text-sm text-ink-600">
        Showing {first} to {last} of {total}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <PagerLink href={libraryHref(filters, page - 1)} isDisabled={page <= 1} rel="prev">
          <ChevronLeftIcon aria-hidden />
          Previous
        </PagerLink>
        <span className="text-sm" aria-current="page">
          Page {page} of {pageCount}
        </span>
        <PagerLink href={libraryHref(filters, page + 1)} isDisabled={page >= pageCount} rel="next">
          Next
          <ChevronRightIcon aria-hidden />
        </PagerLink>
      </div>
    </nav>
  );
}
