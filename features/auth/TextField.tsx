import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TextFieldProps = {
  name: string;
  label: string;
  hint?: string;
  autoComplete?: string;
  maxLength?: number;
  defaultValue?: string;
  error?: string;
  onChange?: () => void;
};

/** A labelled text input for the sign-in pages, with an optional hint and its error. */
export function TextField({ name, label, hint, autoComplete, maxLength, defaultValue, error, onChange }: Readonly<TextFieldProps>) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      {hint && <FieldDescription id={`${name}-hint`}>{hint}</FieldDescription>}
      <Input
        id={name}
        name={name}
        autoComplete={autoComplete}
        maxLength={maxLength}
        defaultValue={defaultValue}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        onChange={onChange}
      />
      <FieldError id={`${name}-error`}>{error}</FieldError>
    </Field>
  );
}
