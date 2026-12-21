"use client"

import * as React from "react"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/fields/field"

/** The ARIA wiring a control inside a FormField needs. */
export type ControlProps = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }

export type FormFieldProps = {
  id: string
  label: React.ReactNode
  hint?: React.ReactNode
  /** Class for the hint, e.g. "sr-only" to keep it for screen readers only. */
  hintClassName?: string
  error?: string
  /** Shows a red asterisk after the label. */
  required?: boolean
  /** Shown at the end of the label row, e.g. a "Forgot password?" link. */
  labelAction?: React.ReactNode
  /** Extra ids to add to aria-describedby, after the hint and error. */
  describedBy?: string
  className?: string
  /** Renders the control with the id and ARIA props it needs. */
  children: (control: ControlProps) => React.ReactNode
  /** Rendered after the error, e.g. a rules checklist. */
  footer?: React.ReactNode
}

/** The shared label, hint and error layout. Use it directly to wrap special controls such as a combobox. */
export function FormField({ id, label, hint, hintClassName, error, required, labelAction, describedBy, className, children, footer }: Readonly<FormFieldProps>) {
  const describedByIds = [hint && `${id}-hint`, error && `${id}-error`, describedBy].filter(Boolean).join(" ") || undefined
  const labelElement = (
    <FieldLabel htmlFor={id}>
      {label}
      {required && (
        <>
          {" "}
          <span aria-hidden className="text-danger">
            *
          </span>
        </>
      )}
    </FieldLabel>
  )
  return (
    <Field data-invalid={!!error} className={className}>
      {labelAction ? (
        <div className="flex items-baseline justify-between gap-4">
          {labelElement}
          {labelAction}
        </div>
      ) : (
        labelElement
      )}
      {hint && <FieldDescription id={`${id}-hint`} className={hintClassName}>{hint}</FieldDescription>}
      {children({ id, "aria-invalid": !!error, "aria-describedby": describedByIds })}
      <FieldError id={`${id}-error`}>{error}</FieldError>
      {footer}
    </Field>
  )
}
