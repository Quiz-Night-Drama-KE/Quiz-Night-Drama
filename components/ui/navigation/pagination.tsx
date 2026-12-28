"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const PAGE_SIZE = 10

function usePagination<Item>(items: Item[], pageSize = PAGE_SIZE) {
  const [state, setState] = React.useState({ page: 1, items })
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
  label: string
} & (
  | { onPageChange: (page: number) => void; hrefs?: never }
  | { hrefs: { previous: string | null; next: string | null }; onPageChange?: never }
)

const STEP = buttonVariants({ variant: "outline", size: "sm" })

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

function PaginationFor({ pager, label }: Readonly<{ pager: ReturnType<typeof usePagination>; label: string }>) {
  return <Pagination {...pager} label={label} onPageChange={pager.setPage} />
}

export { Pagination, PaginationFor, usePagination }
