import type * as React from "react"
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, WarningIcon, type AppIcon } from "@/components/icons"
import { cn } from "@/lib/utils"

// Banners use their tone's background at half strength: a whole paragraph on the full chip colour is too heavy.
const TONES: Record<"info" | "warning" | "success" | "danger", { icon: AppIcon; box: string; icon_: string }> = {
  info: { icon: InfoIcon, box: "border-cyan-200 bg-cyan-50", icon_: "text-cyan-700" },
  warning: { icon: WarningIcon, box: "border-warning/30 bg-warning-bg/50", icon_: "text-warning" },
  success: { icon: CircleCheckIcon, box: "border-success/30 bg-success-bg/50", icon_: "text-success" },
  danger: { icon: CircleAlertIcon, box: "border-danger/30 bg-danger-bg/50", icon_: "text-danger" },
}

type NoticeProps = {
  tone?: keyof typeof TONES
  title?: React.ReactNode
  children?: React.ReactNode
  action?: React.ReactNode
  className?: string
  /** "alert" interrupts screen readers; use it for errors and problems that block the person. */
  role?: "alert" | "status"
}

/** A banner with an icon: problems, things to check, and confirmations. Text stays dark for easy reading. */
function Notice({ tone = "info", title, children, action, className, role }: Readonly<NoticeProps>) {
  const { icon: Icon, box, icon_ } = TONES[tone]
  return (
    <div role={role} data-slot="notice" data-tone={tone} className={cn("flex gap-2.5 rounded-md border px-3.5 py-2.5 text-[0.92rem] text-ink-900", box, className)}>
      <Icon aria-hidden className={cn("mt-0.5 size-4.5 shrink-0", icon_)} />
      <div className="grid min-w-0 flex-1 gap-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className="text-ink-700 [&_b]:text-ink-900">{children}</div>}
        {action && <div className="mt-0.5">{action}</div>}
      </div>
    </div>
  )
}

export { Notice }
