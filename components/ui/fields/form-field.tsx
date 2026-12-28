"use client"

import * as React from "react"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/fields/field"

export type ControlProps = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }

export type FormFieldProps = {
  id: string
  label: React.ReactNode
  hint?: React.ReactNode
  hintClassName?: string
  error?: string
  required?: boolean
  labelAction?: React.ReactNode
  describedBy?: string
  className?: string
  children: (control: ControlProps) => React.ReactNode
  footer?: React.ReactNode
}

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
