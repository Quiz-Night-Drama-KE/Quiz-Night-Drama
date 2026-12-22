"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const PAGE_SIZE = 10

/** One page of a list at a time. Goes back to the first page when the list itself changes (a new search or filter). */
function usePagination<Item>(items: Item[], pageSize = PAGE_SIZE) {
  const [state, setState] = React.useState({ page: 1, items })
  // A different list (e.g. new search results) starts again at page 1.
  const page = state.items === items ? state.page : 1
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(page, pageCount)
  const first = (current - 1) * pageSize
  return {
    pageItems: items.slice(first, first + pageSize),
    page: current,
    pageCount,
    first: items.length ? first + 1 : 0,
    last: Math.min(first + pageSize, items.length),
    total: items.length,
    setPage: (next: number) => setState({ page: next, items }),
  }
}

type PaginationProps = {
  page: number
  pageCount: number
  first: number
  last: number
  total: number
  /** What the list holds, for screen readers, e.g. "quiz nights". */
  label: string
} & (
  | { onPageChange: (page: number) => void; hrefs?: never }
  /** Pages paged on the server: real links, so each page has an address and Back works. Null at either end. */
  | { hrefs: { previous: string | null; next: string | null }; onPageChange?: never }
)

const STEP = buttonVariants({ variant: "outline", size: "sm" })

/** Previous or Next: a link to the page when paging by address, otherwise a button. */
function Step({ href, isDisabled, onClick, rel, children }: Readonly<{ href?: string | null; isDisabled: boolean; onClick?: () => void; rel: string; children: React.ReactNode }>) {
  if (href === undefined) {
    return (
      <Button variant="outline" size="sm" disabled={isDisabled} onClick={onClick}>
        {children}
      </Button>
    )
  }
  if (isDisabled || !href) {
    return (
      <span aria-disabled className={cn(STEP, "pointer-events-none opacity-45")}>
        {children}
      </span>
    )
  }
  return (
    <Link href={href} rel={rel} className={STEP}>
      {children}
    </Link>
  )
}

/** "11–20 of 34" with Previous and Next, as buttons or (paged on the server) links. Hidden when everything fits on one page. */
function Pagination({ page, pageCount, first, last, total, label, onPageChange, hrefs }: Readonly<PaginationProps>) {
  if (pageCount <= 1) return null
  return (
    <nav aria-label={`Pages of ${label}`} className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <p className="text-sm text-ink-600" aria-live="polite">
        {first}–{last} of {total}
      </p>
      <div className="flex gap-2">
        <Step href={hrefs?.previous} isDisabled={page <= 1} onClick={() => onPageChange?.(page - 1)} rel="prev">
          <ChevronLeftIcon aria-hidden />
          Previous
        </Step>
        <Step href={hrefs?.next} isDisabled={page >= pageCount} onClick={() => onPageChange?.(page + 1)} rel="next">
          Next
          <ChevronRightIcon aria-hidden />
        </Step>
      </div>
    </nav>
  )
}

/** The usual pairing: a list's current page plus its controls. */
function PaginationFor({ pager, label }: Readonly<{ pager: ReturnType<typeof usePagination>; label: string }>) {
  return <Pagination {...pager} label={label} onPageChange={pager.setPage} />
}

export { Pagination, PaginationFor, usePagination }
