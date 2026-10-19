"use client";

import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PASSWORD_RULES } from "./schema";

type PasswordFieldProps = {
  /** Defaults to "password"; set it when a page has more than one password field. */
  id?: string;
  name?: string;
  label?: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  /** Show the password rules under the field and tick them off while typing. */
  showRules?: boolean;
  labelAction?: React.ReactNode;
  onChange?: () => void;
};

export function PasswordField({ id = "password", name = "password", label = "Password", autoComplete, error, showRules, labelAction, onChange }: Readonly<PasswordFieldProps>) {
  const [isVisible, setIsVisible] = useState(false);
  const [value, setValue] = useState("");
  const describedBy = [error ? `${id}-error` : "", showRules ? `${id}-rules` : ""].filter(Boolean).join(" ");

  return (
    <Field data-invalid={!!error}>
      <div className="flex items-baseline justify-between gap-4">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {labelAction}
      </div>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={describedBy || undefined}
          className="pr-13"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            onChange?.();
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
      <FieldError id={`${id}-error`}>{error}</FieldError>
      {showRules && (
        <ul id={`${id}-rules`} className="grid gap-0.5 text-sm text-ink-600">
          {PASSWORD_RULES.map((rule) => {
            const isMet = rule.test(value);
            return (
              <li key={rule.key} className={cn("flex items-center gap-2", isMet && "text-success")}>
                <span
                  aria-hidden
                  className={cn("size-2 rounded-full border-[1.5px] border-current", isMet && "bg-current")}
                />
                {rule.label}
                <span className="sr-only">{isMet ? "(done)" : "(not yet)"}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Field>
  );
}
