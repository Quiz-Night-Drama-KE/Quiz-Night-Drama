"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialogs/dialog";
import { FormField, TextField } from "@/components/ui/fields/form-fields";
import { CreatableCombobox } from "@/components/ui/select/creatable-combobox";
import { DatePicker } from "@/components/ui/dates/date-picker";
import { useUnsavedChanges, useValuesDirty } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { nextQuizDate } from "@/lib/nights/dates";
import { defaultNightTitle } from "@/lib/nights/title";
import type { VenueOption } from "@/lib/venues/options";
import { type NewNightField, type NewNightState } from "../schema";

export type NightDetails = Record<NewNightField, string>;

type NightDetailsAction = (previous: NewNightState, formData: FormData) => Promise<NewNightState>;

function blankValues(): NightDetails {
  const date = nextQuizDate();
  return { venue: "", night_date: date, title: defaultNightTitle("", date) };
}

type NightDetailsFormProps = {
  action: NightDetailsAction;
  venues: VenueOption[];
  initialValues?: NightDetails;
  submitLabel: string;
  pendingLabel: string;
  /** Called once saved, with the result (Duplicate uses its new night's id). */
  onSaved: (result: NewNightState) => void;
  /**
   * A venue and date this night can't take, checked as the host types (Duplicate: the original's own). The server
   * still checks every other night when saving, and its answer lands on the same two fields.
   */
  takenSlot?: { venue: string; night_date: string; message: string };
};

const sameVenue = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Venue, date and title. Used to create a night and to edit its details. */
export function NightDetailsForm({ action, venues, initialValues, submitLabel, pendingLabel, onSaved, takenSlot }: Readonly<NightDetailsFormProps>) {
  const [state, formAction, isPending] = useActionState<NewNightState, FormData>(action, {});
  const [values, setValues] = useState<NightDetails>(() => initialValues ?? blankValues());
  // The title follows the venue and date until the host types their own.
  useUnsavedChanges(useValuesDirty(values));
  const [isTitleTouched, setIsTitleTouched] = useState(() => !!initialValues && initialValues.title !== defaultNightTitle(initialValues.venue, initialValues.night_date));
  const [fixed, setFixed] = useState<{ result: NewNightState; fields: Set<NewNightField> }>({ result: state, fields: new Set() });

  useEffect(() => {
    if (state.savedCount) onSaved(state);
    // Only a new save calls it again, not a new state object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.savedCount, onSaved]);

  const isTaken = !!takenSlot && !!values.venue.trim() && sameVenue(values.venue, takenSlot.venue) && values.night_date === takenSlot.night_date;
  const errorFor = (field: NewNightField) => {
    if (isTaken && field === "night_date") return takenSlot.message;
    if (isTaken && field === "venue") return "Or pick another venue for this date.";
    return fixed.result === state && fixed.fields.has(field) ? undefined : state.errors?.[field];
  };

  const update = (field: NewNightField, value: string) => {
    setValues((previous) => {
      const next = { ...previous, [field]: value };
      if (field !== "title" && !isTitleTouched) next.title = defaultNightTitle(next.venue, next.night_date);
      return next;
    });
    if (field === "title") setIsTitleTouched(value.trim() !== "" && value !== defaultNightTitle(values.venue, values.night_date));
    // Venue and date clash together, so changing either one clears both.
    const pair: NewNightField[] = field === "venue" || field === "night_date" ? ["venue", "night_date"] : [field];
    const alsoFixed: NewNightField[] = field === "title" || isTitleTouched ? pair : [...pair, "title"];
    const fields = new Set(fixed.result === state ? fixed.fields : []);
    alsoFixed.forEach((name) => fields.add(name));
    setFixed({ result: state, fields });
  };

  return (
    <form
      action={formAction}
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        if (isTaken) event.preventDefault();
      }}
    >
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
