import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PagerLinkProps = {
  href: string;
  isDisabled: boolean;
  rel: string;
  children: React.ReactNode;
};

function PagerLink({ href, isDisabled, rel, children }: Readonly<PagerLinkProps>) {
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

type QuizPagerProps = {
  quizId: string;
  page: number;
  pageCount: number;
  first: number;
  last: number;
  total: number;
};

/** Previous and next links through a past quiz's questions. */
export function QuizPager({ quizId, page, pageCount, first, last, total }: Readonly<QuizPagerProps>) {
  const pageLink = (target: number) => (target === 1 ? `/past-quizzes/${quizId}` : `/past-quizzes/${quizId}?page=${target}`);
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-4">
      <span className="text-sm text-ink-600">
        Showing {first} to {last} of {total}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <PagerLink href={pageLink(page - 1)} isDisabled={page <= 1} rel="prev">
          <ChevronLeftIcon aria-hidden />
          Previous
        </PagerLink>
        <span className="text-sm" aria-current="page">
          Page {page} of {pageCount}
        </span>
        <PagerLink href={pageLink(page + 1)} isDisabled={page >= pageCount} rel="next">
          Next
          <ChevronRightIcon aria-hidden />
        </PagerLink>
      </div>
    </nav>
  );
}
