"use client"

import * as React from "react"
import { EyeIcon, EyeOffIcon } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { FormField, type FormFieldProps } from "@/components/ui/fields/form-field"
import { Input } from "@/components/ui/inputs/input"
import { cn } from "@/lib/utils"

export type PasswordRule = { key: string; label: string; test: (value: string) => boolean }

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
export function PasswordField({ name = "password", id = "password", label = "Password", hint, hintClassName, error, required, labelAction, fieldClassName, autoComplete, placeholder, rules, onChange }: Readonly<PasswordFieldProps>) {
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
