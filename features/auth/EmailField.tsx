import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type EmailFieldProps = { defaultValue?: string; error?: string; onChange?: () => void };

export function EmailField({ defaultValue, error, onChange }: Readonly<EmailFieldProps>) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor="email">Email</FieldLabel>
      <Input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        defaultValue={defaultValue}
        aria-invalid={!!error}
        aria-describedby={error ? "email-error" : undefined}
        onChange={onChange}
      />
      <FieldError id="email-error">{error}</FieldError>
    </Field>
  );
}
