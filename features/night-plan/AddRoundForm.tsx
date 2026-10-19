"use client";

import { PlusIcon } from "@/components/icons";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { CreatableCombobox } from "@/components/ui/creatable-combobox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormMessage } from "@/features/auth/FormMessage";
import { addRound } from "./actions";
import type { RoundFormState } from "./roundSchema";

type Field = "topic" | "planned_count" | "ai_notes";

type AddRoundFormProps = { nightId: string; topics: string[]; onSaved: () => void };

/** Topic, number of questions and AI notes for a new round. Shown inside AddRoundDialog. */
export function AddRoundForm({ nightId, topics, onSaved }: Readonly<AddRoundFormProps>) {
  const [state, formAction, isPending] = useActionState<RoundFormState, FormData>(addRound.bind(null, nightId), {});
  const [fixed, setFixed] = useState<{ result: RoundFormState; fields: Set<Field> }>({ result: state, fields: new Set() });
  const errorFor = (field: Field) => (fixed.result === state && fixed.fields.has(field) ? undefined : state.errors?.[field]);
  const clear = (field: Field) => () => setFixed({ result: state, fields: new Set(fixed.result === state ? fixed.fields : []).add(field) });
  const [topic, setTopic] = useState("");
  const [savedFor, setSavedFor] = useState(state.savedCount);
  if (savedFor !== state.savedCount) {
    // A round was just added: close the dialog (the next one starts empty).
    setSavedFor(state.savedCount);
    setTopic("");
    queueMicrotask(onSaved);
  }
  // Topics created here show straight away; once a round uses one, it's offered org-wide from then on.
  const [createdTopics, setCreatedTopics] = useState<string[]>([]);
  const topicOptions = [...new Set([...topics, ...createdTopics])].sort((a, b) => a.localeCompare(b));

  return (
      <form action={formAction} noValidate className="grid gap-3">
        <div className="grid gap-3 min-[600px]:grid-cols-[2fr_1fr] min-[600px]:items-start">
          <Field data-invalid={!!errorFor("topic")}>
            <FieldLabel htmlFor="round-topic">Topic</FieldLabel>
            <CreatableCombobox
              id="round-topic"
              name="topic"
              options={topicOptions}
              value={topic}
              onValueChange={(value) => {
                setTopic(value);
                clear("topic")();
              }}
              onCreate={(value) => setCreatedTopics((previous) => [...previous, value])}
              createLabel={(value) => `Create topic “${value}”`}
              placeholder="Search or create a topic"
              invalid={!!errorFor("topic")}
              describedBy={errorFor("topic") ? "round-topic-error" : undefined}
            />
            <FieldError id="round-topic-error">{errorFor("topic")}</FieldError>
          </Field>
          <Field data-invalid={!!errorFor("planned_count")}>
            <FieldLabel htmlFor="round-count">Number of questions</FieldLabel>
            <Input
              id="round-count"
              name="planned_count"
              type="number"
              inputMode="numeric"
              min={1}
              max={21}
              defaultValue={10}
              aria-invalid={!!errorFor("planned_count")}
              aria-describedby={errorFor("planned_count") ? "round-count-error" : undefined}
              onChange={clear("planned_count")}
            />
            <FieldError id="round-count-error">{errorFor("planned_count")}</FieldError>
          </Field>
        </div>
        <Field data-invalid={!!errorFor("ai_notes")}>
          <FieldLabel htmlFor="round-notes">Notes for AI</FieldLabel>
          <FieldDescription id="round-notes-hint">Optional. Used whenever you generate questions for this round.</FieldDescription>
          <Textarea
            id="round-notes"
            name="ai_notes"
            placeholder="Optional, e.g. “focus on 2000s Genge” or “no politics after 2013”"
            aria-invalid={!!errorFor("ai_notes")}
            aria-describedby={["round-notes-hint", errorFor("ai_notes") ? "round-notes-error" : ""].filter(Boolean).join(" ")}
            onChange={clear("ai_notes")}
          />
          <FieldError id="round-notes-error">{errorFor("ai_notes")}</FieldError>
        </Field>
        <FormMessage>{state.errors?.form}</FormMessage>
        <DialogFooter className="justify-end">
          <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
          <Button type="submit" disabled={isPending}>
            <PlusIcon aria-hidden />
            {isPending ? "Adding…" : "Add round"}
          </Button>
        </DialogFooter>
      </form>
  );
}
