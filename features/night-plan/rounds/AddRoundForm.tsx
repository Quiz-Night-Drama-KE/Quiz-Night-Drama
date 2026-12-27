"use client";

import { roundWithTopic } from "@/lib/nights/topics";
import { PlusIcon } from "@/components/icons";
import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialogs/dialog";
import { FormField, TextField } from "@/components/ui/fields/form-fields";
import { CreatableCombobox } from "@/components/ui/select/creatable-combobox";
import {
  useFormDirty,
  useUnsavedChanges,
} from "@/components/ui/unsaved-changes";
import { FormMessage } from "@/features/auth/form/FormMessage";
import { addRound, updateRound } from "../actions";
import type { RoundFormState } from "./roundSchema";

type Field = "topic" | "planned_count";

type AddRoundFormProps = {
  nightId: string;
  topics: string[];
  /** Topics the night's rounds already use: left out of the suggestions (mixed ones like General Knowledge stay). */
  usedTopics?: string[];
  /** Set to edit this round instead of adding one; `focusCount` starts on the number of questions. */
  editing?: { roundId: string; topic: string; plannedCount: number; focusCount?: boolean };
  onSaved: () => void;
};

/** Topic and number of questions for a new round. Notes for AI are asked for when the host writes questions with AI. Shown inside AddRoundDialog. */
export function AddRoundForm({
  nightId,
  topics,
  usedTopics = [],
  editing,
  onSaved,
}: Readonly<AddRoundFormProps>) {
  const [state, formAction, isPending] = useActionState<
    RoundFormState,
    FormData
  >(editing ? updateRound.bind(null, nightId, editing.roundId) : addRound.bind(null, nightId), {});
  const [fixed, setFixed] = useState<{
    result: RoundFormState;
    fields: Set<Field>;
  }>({ result: state, fields: new Set() });
  const errorFor = (field: Field) =>
    fixed.result === state && fixed.fields.has(field)
      ? undefined
      : state.errors?.[field];
  const clear = (field: Field) => () =>
    setFixed({
      result: state,
      fields: new Set(fixed.result === state ? fixed.fields : []).add(field),
    });
  const [topic, setTopic] = useState(editing?.topic ?? "");
  const formRef = useRef<HTMLFormElement>(null);
  useUnsavedChanges(useFormDirty(formRef, { resetKey: state.savedCount }));
  const [savedFor, setSavedFor] = useState(state.savedCount);
  if (savedFor !== state.savedCount) {
    // A round was just added: close the dialog (the next one starts empty).
    setSavedFor(state.savedCount);
    setTopic("");
    queueMicrotask(onSaved);
  }
  // Topics created here show straight away; once a round uses one, it's offered org-wide from then on.
  const [createdTopics, setCreatedTopics] = useState<string[]>([]);
  const topicOptions = [...new Set([...topics, ...createdTopics])]
    .filter((option) => roundWithTopic(option, usedTopics) === null)
    .sort((a, b) => a.localeCompare(b));

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-3">
      <FormField id="round-topic" label="Topic" error={errorFor("topic")}>
        {(control) => (
          <CreatableCombobox
            id={control.id}
            name="topic"
            options={topicOptions}
            value={topic}
            onValueChange={(value) => {
              setTopic(value);
              clear("topic")();
            }}
            onCreate={(value) =>
              setCreatedTopics((previous) => [...previous, value])
            }
            createLabel={(value) => `Create topic “${value}”`}
            placeholder="Search or create a topic"
            invalid={control["aria-invalid"]}
            describedBy={control["aria-describedby"]}
          />
        )}
      </FormField>
      <TextField
        id="round-count"
        name="planned_count"
        label="Number of questions"
        hint="Up to 21 questions per round."
        type="number"
        inputMode="numeric"
        min={1}
        max={21}
        defaultValue={editing?.plannedCount ?? 10}
        autoFocus={editing?.focusCount}
        onFocus={(event) => editing?.focusCount && event.currentTarget.select()}
        error={errorFor("planned_count")}
        onChange={clear("planned_count")}
      />

      <FormMessage>{state.errors?.form}</FormMessage>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={isPending}>
          {!editing && <PlusIcon aria-hidden />}
          {editing ? (isPending ? "Saving…" : "Save round") : isPending ? "Adding…" : "Add round"}
        </Button>
      </DialogFooter>
    </form>
  );
}
