"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { TextareaField, TextField } from "@/components/ui/form-fields";
import { useUnsavedChanges, useValuesDirty } from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/FormMessage";
import { MAX_PLAYERS_PER_TEAM, MAX_TEAMS } from "@/lib/live/teamLimits";
import { saveVenue } from "./actions";
import type { VenueRow } from "./queries";
import { VENUE_NAME_MAX, VENUE_NOTES_MAX, type VenueField, type VenueInput, type VenueResult } from "./schema";

const valuesFor = (venue?: VenueRow): VenueInput => ({
  name: venue?.name ?? "",
  area: venue?.area ?? "",
  notes: venue?.notes ?? "",
  maxTeams: venue?.defaultMaxTeams ? String(venue.defaultMaxTeams) : "",
  playersPerTeam: venue?.defaultPlayersPerTeam ? String(venue.defaultPlayersPerTeam) : "",
});

type VenueFormProps = { venue?: VenueRow; onSaved: () => void };

function VenueForm({ venue, onSaved }: Readonly<VenueFormProps>) {
  const [values, setValues] = useState<VenueInput>(() => valuesFor(venue));
  const [result, setResult] = useState<VenueResult>({});
  const [isPending, startTransition] = useTransition();
  useUnsavedChanges(useValuesDirty(values));

  const update = (field: VenueField, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setResult((previous) => (previous.errors?.[field] ? { ...previous, errors: { ...previous.errors, [field]: undefined } } : previous));
  };

  const save = () =>
    startTransition(async () => {
      const saved = await saveVenue(venue?.id ?? null, values);
      setResult(saved);
      if (!saved.error && !saved.errors) onSaved();
    });

  const errors = result.errors ?? {};
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <TextField
        id="venue-name"
        label="Name"
        required
        maxLength={VENUE_NAME_MAX}
        autoComplete="off"
        error={errors.name}
        value={values.name}
        onChange={(event) => update("name", event.target.value)}
        hint={venue ? "Renaming changes the venue on every quiz night held here." : undefined}
      />
      <TextField
        id="venue-area"
        label="Area"
        placeholder="e.g. Westlands"
        maxLength={VENUE_NAME_MAX}
        autoComplete="off"
        error={errors.area}
        value={values.area}
        onChange={(event) => update("area", event.target.value)}
      />
      <div className="grid gap-4 min-[480px]:grid-cols-2">
        <TextField
          id="venue-max-teams"
          label="Usual most teams"
          hint="Filled in when you go live here."
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_TEAMS}
          placeholder="No limit"
          error={errors.maxTeams}
          value={values.maxTeams}
          onChange={(event) => update("maxTeams", event.target.value)}
        />
        <TextField
          id="venue-players"
          label="Usual players per team"
          hint="Filled in when you go live here."
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_PLAYERS_PER_TEAM}
          placeholder="No limit"
          error={errors.playersPerTeam}
          value={values.playersPerTeam}
          onChange={(event) => update("playersPerTeam", event.target.value)}
        />
      </div>
      <TextareaField
        id="venue-notes"
        label="Notes"
        hint="Only your team sees these, e.g. who to ask for, sound setup."
        maxLength={VENUE_NOTES_MAX}
        rows={3}
        error={errors.notes}
        value={values.notes}
        onChange={(event) => update("notes", event.target.value)}
      />
      <FormMessage>{result.error}</FormMessage>
      <DialogFooter className="justify-end">
        <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : venue ? "Save venue" : "Add venue"}
        </Button>
      </DialogFooter>
    </form>
  );
}

type VenueDialogProps = {
  /** The venue to edit, or none to add one. */
  venue?: VenueRow;
  /** Renders the button that opens the dialog. */
  renderTrigger: (open: () => void) => React.ReactNode;
};

/** Add or edit a venue. Closing with unsaved changes asks first (the app-wide guard). */
export function VenueDialog({ venue, renderTrigger }: Readonly<VenueDialogProps>) {
  const [isOpen, setIsOpen] = useState(false);
  // A new key each time it opens gives the form fresh values and no old errors.
  const [formKey, setFormKey] = useState(0);
  const open = () => {
    setFormKey((key) => key + 1);
    setIsOpen(true);
  };
  return (
    <>
      {renderTrigger(open)}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="min-[860px]:w-[min(560px,calc(100vw-1.5rem))]">
          <DialogTitle>{venue ? `Edit ${venue.name}` : "Add a venue"}</DialogTitle>
          {!venue && <DialogDescription className="-mt-2 text-ink-600">Save a place you run quizzes so you can pick it for each night.</DialogDescription>}
          <VenueForm key={formKey} venue={venue} onSaved={() => setIsOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
