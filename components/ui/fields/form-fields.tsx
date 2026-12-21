"use client"

import * as React from "react"
import { FormField, type FormFieldProps } from "@/components/ui/fields/form-field"
import { Input } from "@/components/ui/inputs/input"
import { Textarea } from "@/components/ui/inputs/textarea"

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

type TextareaFieldProps = SharedFieldProps & Omit<React.ComponentProps<typeof Textarea>, "id" | "name" | "required">

/** A labelled textarea with an optional hint and its error. */
function TextareaField({ name, id = name as string, label, hint, hintClassName, error, required, labelAction, fieldClassName, ...textareaProps }: Readonly<TextareaFieldProps>) {
  return (
    <FormField id={id} label={label} hint={hint} hintClassName={hintClassName} error={error} required={required} labelAction={labelAction} className={fieldClassName}>
      {(control) => <Textarea name={name} required={required} {...textareaProps} {...control} />}
    </FormField>
  )
}

export { FormField } from "@/components/ui/fields/form-field"
export { PasswordField, type PasswordRule } from "@/components/ui/inputs/password-field"
export { TextField, EmailField, TextareaField }
