"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialogs/dialog";
import { Checkbox } from "@/components/ui/inputs/checkbox";
import { FormField, TextField } from "@/components/ui/fields/form-fields";
import { CreatableCombobox } from "@/components/ui/select/creatable-combobox";
import { DatePicker } from "@/components/ui/dates/date-picker";
import { useUnsavedChanges, useValuesDirty } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { nextQuizDate } from "@/lib/nights/dates";
import { defaultNightTitle } from "@/lib/nights/title";
import type { VenueOption } from "@/lib/venues/options";
import { DEFAULT_QUESTION_SECONDS, type NewNightField, type NewNightState } from "../schema";

export type NightDetails = Record<NewNightField, string>;

type NightDetailsAction = (previous: NewNightState, formData: FormData) => Promise<NewNightState>;

function blankValues(): NightDetails {
  const date = nextQuizDate();
  return { venue: "", night_date: date, title: defaultNightTitle("", date), question_seconds: String(DEFAULT_QUESTION_SECONDS), final_bonus: "" };
}

type NightDetailsFormProps = {
  action: NightDetailsAction;
  venues: VenueOption[];
  initialValues?: NightDetails;
  submitLabel: string;
  pendingLabel: string;
  onSaved: () => void;
};

/** Venue, date and title. Used to create a night and to edit its details. */
export function NightDetailsForm({ action, venues, initialValues, submitLabel, pendingLabel, onSaved }: Readonly<NightDetailsFormProps>) {
  const [state, formAction, isPending] = useActionState<NewNightState, FormData>(action, {});
  const [values, setValues] = useState<NightDetails>(() => initialValues ?? blankValues());
  // The title follows the venue and date until the host types their own.
  useUnsavedChanges(useValuesDirty(values));
  const [isTitleTouched, setIsTitleTouched] = useState(() => !!initialValues && initialValues.title !== defaultNightTitle(initialValues.venue, initialValues.night_date));
  const [fixed, setFixed] = useState<{ result: NewNightState; fields: Set<NewNightField> }>({ result: state, fields: new Set() });

  useEffect(() => {
    if (state.savedCount) onSaved();
  }, [state.savedCount, onSaved]);

  const errorFor = (field: NewNightField) => (fixed.result === state && fixed.fields.has(field) ? undefined : state.errors?.[field]);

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

  return (
    <form action={formAction} noValidate className="grid gap-4">
      <div className="grid gap-4 min-[600px]:grid-cols-2">
        <FormField id="night-venue" label="Venue" error={errorFor("venue")} required>
          {(control) => (
            <CreatableCombobox
              id={control.id}
              name="venue"
              options={venues.map((venue) => venue.name)}
              value={values.venue}
              onValueChange={(value) => update("venue", value)}
              createLabel={(value) => `Add new venue “${value}”`}
              placeholder="Pick a saved venue or add a new one"
              invalid={control["aria-invalid"]}
              describedBy={control["aria-describedby"]}
            />
          )}
        </FormField>
        <FormField id="night-night_date" label="Date" error={errorFor("night_date")} required>
          {(control) => (
            <DatePicker
              id={control.id}
              name="night_date"
              value={values.night_date}
              onValueChange={(value) => update("night_date", value)}
              invalid={control["aria-invalid"]}
              describedBy={control["aria-describedby"]}
            />
          )}
        </FormField>
        <TextField
          id="night-title"
          name="title"
          label="Title"
          placeholder="e.g. Friday trivia #42"
          required
          error={errorFor("title")}
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          fieldClassName="min-[600px]:col-span-2"
        />
        <TextField
          id="night-question-seconds"
          name="question_seconds"
          label="Seconds per question"
          hint="How long teams get to answer each question tonight. The clock shows on the venue screen and phones."
          type="number"
          inputMode="numeric"
          min={5}
          max={300}
          required
          error={errorFor("question_seconds")}
          value={values.question_seconds}
          onChange={(event) => update("question_seconds", event.target.value)}
          fieldClassName="min-[600px]:col-span-2"
        />
        <div className="flex items-start gap-3 min-[600px]:col-span-2">
          <input type="hidden" name="final_bonus" value={values.final_bonus} />
          <Checkbox
            id="night-final-bonus"
            aria-describedby="night-final-bonus-hint"
            checked={values.final_bonus === "on"}
            onCheckedChange={(checked) => update("final_bonus", checked ? "on" : "")}
            className="mt-0.5"
          />
          <div className="grid gap-0.5">
            <label htmlFor="night-final-bonus" className="font-bold">
              Double points on the last question
            </label>
            <p id="night-final-bonus-hint" className="text-sm text-ink-600">
              A final twist: the night’s last question is worth twice as much. The venue screen announces it.
            </p>
          </div>
        </div>
      </div>
      <FormMessage>{state.errors?.form}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
