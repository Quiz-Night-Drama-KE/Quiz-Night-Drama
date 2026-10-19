"use client";

import { FabPlusIcon, PlusIcon } from "@/components/icons";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { CreatableCombobox } from "@/components/ui/creatable-combobox";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/features/auth/FormMessage";
import { nextQuizDate } from "@/lib/nights/dates";
import { defaultNightTitle } from "@/lib/nights/title";
import { createNight } from "./actions";
import type { NewNightField, NewNightState } from "./schema";

export type NightDetails = Record<NewNightField, string>;

type NightDetailsAction = (previous: NewNightState, formData: FormData) => Promise<NewNightState>;

function blankValues(): NightDetails {
  const date = nextQuizDate();
  return { venue: "", night_date: date, title: defaultNightTitle("", date) };
}

type NightDetailsFormProps = {
  action: NightDetailsAction;
  venues: string[];
  initialValues?: NightDetails;
  submitLabel: string;
  pendingLabel: string;
  onSaved: () => void;
};

/** Venue, date and title. Used to create a night and to edit its details. */
export function NightDetailsForm({ action, venues, initialValues, submitLabel, pendingLabel, onSaved }: NightDetailsFormProps) {
  const [state, formAction, isPending] = useActionState<NewNightState, FormData>(action, {});
  const [values, setValues] = useState<NightDetails>(() => initialValues ?? blankValues());
  // The title follows the venue and date until the host types their own.
  const [isTitleTouched, setIsTitleTouched] = useState(
    () => !!initialValues && initialValues.title !== defaultNightTitle(initialValues.venue, initialValues.night_date),
  );
  const [fixed, setFixed] = useState<{ result: NewNightState; fields: Set<NewNightField> }>({ result: state, fields: new Set() });

  useEffect(() => {
    if (state.savedCount) onSaved();
  }, [state.savedCount, onSaved]);

  const errorFor = (field: NewNightField) =>
    fixed.result === state && fixed.fields.has(field) ? undefined : state.errors?.[field];

  const update = (field: NewNightField, value: string) => {
    setValues((previous) => {
      const next = { ...previous, [field]: value };
      if (field !== "title" && !isTitleTouched) next.title = defaultNightTitle(next.venue, next.night_date);
      return next;
    });
    if (field === "title") setIsTitleTouched(value.trim() !== "" && value !== defaultNightTitle(values.venue, values.night_date));
    const alsoFixed: NewNightField[] = field === "title" || isTitleTouched ? [field] : [field, "title"];
    const fields = new Set(fixed.result === state ? fixed.fields : []);
    alsoFixed.forEach((name) => fields.add(name));
    setFixed({ result: state, fields });
  };

  const field = (name: NewNightField, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <Field data-invalid={!!errorFor(name)}>
      <FieldLabel htmlFor={`night-${name}`}>
        {label} <span aria-hidden className="text-red-700">*</span>
      </FieldLabel>
      <Input
        id={`night-${name}`}
        name={name}
        required
        aria-invalid={!!errorFor(name)}
        aria-describedby={errorFor(name) ? `night-${name}-error` : undefined}
        value={values[name]}
        onChange={(event) => update(name, event.target.value)}
        {...props}
      />
      <FieldError id={`night-${name}-error`}>{errorFor(name)}</FieldError>
    </Field>
  );

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <div className="grid gap-4 min-[600px]:grid-cols-2">
        <Field data-invalid={!!errorFor("venue")}>
          <FieldLabel htmlFor="night-venue">
            Venue <span aria-hidden className="text-red-700">*</span>
          </FieldLabel>
          <CreatableCombobox
            id="night-venue"
            name="venue"
            options={venues}
            value={values.venue}
            onValueChange={(value) => update("venue", value)}
            createLabel={(value) => `Use new venue “${value}”`}
            placeholder="Search or add a venue"
            invalid={!!errorFor("venue")}
            describedBy={errorFor("venue") ? "night-venue-error" : undefined}
          />
          <FieldError id="night-venue-error">{errorFor("venue")}</FieldError>
        </Field>
        <Field data-invalid={!!errorFor("night_date")}>
          <FieldLabel htmlFor="night-night_date">
            Date <span aria-hidden className="text-red-700">*</span>
          </FieldLabel>
          <DatePicker
            id="night-night_date"
            name="night_date"
            value={values.night_date}
            onValueChange={(value) => update("night_date", value)}
            invalid={!!errorFor("night_date")}
            describedBy={errorFor("night_date") ? "night-night_date-error" : undefined}
          />
          <FieldError id="night-night_date-error">{errorFor("night_date")}</FieldError>
        </Field>
        <div className="min-[600px]:col-span-2">{field("title", "Title", { placeholder: "e.g. Friday trivia #42" })}</div>
      </div>
      <FormMessage>{state.errors?.form}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function NewNightDialog({ venues }: { venues: string[] }) {
  const [isOpen, setIsOpen] = useState(false);
  // A new key each time the dialog opens gives the form fresh values and no old errors.
  const [formKey, setFormKey] = useState(0);
  const open = () => {
    setFormKey((key) => key + 1);
    setIsOpen(true);
  };

  return (
    <>
      <Button onClick={open} className="max-[859px]:hidden">
        <PlusIcon aria-hidden />
        New quiz night
      </Button>
      <Button
        onClick={open}
        variant="accent"
        size="icon"
        aria-label="New quiz night"
        className="fixed right-4 bottom-[calc(5.4rem+env(safe-area-inset-bottom))] z-25 size-14 min-[860px]:hidden"
      >
        <FabPlusIcon aria-hidden className="size-7" />
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogTitle>New quiz night</DialogTitle>
          <NightDetailsForm
            key={formKey}
            action={createNight}
            venues={venues}
            submitLabel="Create quiz night"
            pendingLabel="Creating…"
            onSaved={() => setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
