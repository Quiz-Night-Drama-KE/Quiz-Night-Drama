"use client"

import * as React from "react"
import { EyeIcon, EyeOffIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

/** The ARIA wiring a control inside a FormField needs. */
type ControlProps = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }

type FormFieldProps = {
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
function FormField({ id, label, hint, hintClassName, error, required, labelAction, describedBy, className, children, footer }: Readonly<FormFieldProps>) {
  const describedByIds = [hint && `${id}-hint`, error && `${id}-error`, describedBy].filter(Boolean).join(" ") || undefined
  const labelElement = (
    <FieldLabel htmlFor={id}>
      {label}
      {required && (
        <>
          {" "}
          <span aria-hidden className="text-red-700">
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

/** A field needs a name, an id, or both; the id defaults to the name. */
type FieldIdentity = { name: string; id?: string } | { name?: string; id: string }

type SharedFieldProps = Omit<FormFieldProps, "id" | "children" | "footer" | "describedBy"> &
  FieldIdentity & {
    /** Class for the outer field. */
    fieldClassName?: string
  }

type TextFieldProps = SharedFieldProps & Omit<React.ComponentProps<typeof Input>, "id" | "name" | "required">

/** A labelled text input with an optional hint and its error. */
function TextField({ name, id = name as string, label, hint, hintClassName, error, required, labelAction, fieldClassName, ...inputProps }: Readonly<TextFieldProps>) {
  return (
    <FormField id={id} label={label} hint={hint} hintClassName={hintClassName} error={error} required={required} labelAction={labelAction} className={fieldClassName}>
      {(control) => <Input name={name} required={required} {...inputProps} {...control} />}
    </FormField>
  )
}

type EmailFieldProps = Omit<React.ComponentProps<typeof Input>, "id" | "name" | "required" | "type"> &
  Omit<SharedFieldProps, "name" | "id" | "label"> & { name?: string; id?: string; label?: React.ReactNode }

/** A labelled email input; defaults to name and id "email". */
function EmailField({ name = "email", label = "Email", ...props }: Readonly<EmailFieldProps>) {
  return <TextField name={name} label={label} type="email" inputMode="email" autoComplete="email" {...props} />
}

type PasswordRule = { key: string; label: string; test: (value: string) => boolean }

type PasswordFieldProps = Omit<FormFieldProps, "id" | "children" | "footer" | "describedBy" | "label"> & {
  id?: string
  fieldClassName?: string
  name?: string
  label?: React.ReactNode
  autoComplete: "current-password" | "new-password"
  placeholder?: string
  /** Rules shown under the field and ticked off while typing. */
  rules?: readonly PasswordRule[]
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
}

/** A labelled password input with a show/hide toggle and an optional live rules checklist. */
function PasswordField({ name = "password", id = "password", label = "Password", hint, hintClassName, error, required, labelAction, fieldClassName, autoComplete, placeholder, rules, onChange }: Readonly<PasswordFieldProps>) {
  const [isVisible, setIsVisible] = React.useState(false)
  const [value, setValue] = React.useState("")
  const hasRules = !!rules?.length

  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      hintClassName={hintClassName}
      error={error}
      required={required}
      labelAction={labelAction}
      className={fieldClassName}
      describedBy={hasRules ? `${id}-rules` : undefined}
      footer={
        hasRules && (
          <ul id={`${id}-rules`} className="grid gap-0.5 text-sm text-ink-600">
            {rules.map((rule) => {
              const isMet = rule.test(value)
              return (
                <li key={rule.key} className={cn("flex items-center gap-2", isMet && "text-success")}>
                  <span aria-hidden className={cn("size-2 rounded-full border-[1.5px] border-current", isMet && "bg-current")} />
                  {rule.label}
                  <span className="sr-only">{isMet ? "(done)" : "(not yet)"}</span>
                </li>
              )
            })}
          </ul>
        )
      }
    >
      {(control) => (
        <div className="relative">
          <Input
            {...control}
            name={name}
            type={isVisible ? "text" : "password"}
            autoComplete={autoComplete}
            placeholder={placeholder}
            required={required}
            className="pr-13"
            value={value}
            onChange={(event) => {
              setValue(event.target.value)
              onChange?.(event)
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-1.5 -translate-y-1/2 text-ink-600 hover:text-ink-900"
            aria-pressed={isVisible}
            aria-label={isVisible ? "Hide password" : "Show password"}
            onClick={() => setIsVisible((visible) => !visible)}
          >
            {isVisible ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        </div>
      )}
    </FormField>
  )
}

type TextareaFieldProps = SharedFieldProps & Omit<React.ComponentProps<typeof Textarea>, "id" | "name" | "required">

/** A labelled textarea with an optional hint and its error. */
function TextareaField({ name, id = name as string, label, hint, hintClassName, error, required, labelAction, fieldClassName, ...textareaProps }: Readonly<TextareaFieldProps>) {
  return (
    <FormField id={id} label={label} hint={hint} hintClassName={hintClassName} error={error} required={required} labelAction={labelAction} className={fieldClassName}>
      {(control) => <Textarea name={name} required={required} {...textareaProps} {...control} />}
    </FormField>
  )
}

export { FormField, TextField, EmailField, PasswordField, TextareaField, type PasswordRule }
