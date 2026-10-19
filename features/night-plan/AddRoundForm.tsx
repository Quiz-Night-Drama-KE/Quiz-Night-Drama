"use client";

import { PlusIcon } from "@/components/icons";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { CreatableCombobox } from "@/components/ui/creatable-combobox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormMessage } from "@/features/auth/FormMessage";
import { addRound } from "./actions";
import type { RoundFormState } from "./roundSchema";

type Field = "topic" | "planned_count" | "ai_notes";

type AddRoundFormProps = { nightId: string; roundCount: number; topics: string[] };

export function AddRoundForm({ nightId, roundCount, topics }: Readonly<AddRoundFormProps>) {
  const [state, formAction, isPending] = useActionState<RoundFormState, FormData>(addRound.bind(null, nightId), {});
  const [fixed, setFixed] = useState<{ result: RoundFormState; fields: Set<Field> }>({ result: state, fields: new Set() });
  const errorFor = (field: Field) => (fixed.result === state && fixed.fields.has(field) ? undefined : state.errors?.[field]);
  const clear = (field: Field) => () => setFixed({ result: state, fields: new Set(fixed.result === state ? fixed.fields : []).add(field) });
  const [topic, setTopic] = useState("");
  const [savedFor, setSavedFor] = useState(state.savedCount);
  if (savedFor !== state.savedCount) {
    // A round was just added: start the next one with an empty topic.
    setSavedFor(state.savedCount);
    setTopic("");
  }
  // Topics created here show straight away; once a round uses one, it's offered org-wide from then on.
  const [createdTopics, setCreatedTopics] = useState<string[]>([]);
  const topicOptions = [...new Set([...topics, ...createdTopics])].sort((a, b) => a.localeCompare(b));

  return (
    <section aria-labelledby="add-round-heading" className="grid gap-3 rounded-lg border-[1.5px] border-dashed border-indigo-200 bg-indigo-50 p-4">
      <h3 id="add-round-heading" className="font-bold">
        {roundCount ? "Add another round" : "Add a round"}
      </h3>
      {/* A new key after each save clears the fields for the next round. */}
      <form key={state.savedCount ?? 0} action={formAction} noValidate className="grid gap-3">
        <div className="grid gap-3 min-[600px]:grid-cols-[2fr_1fr]">
          <Field data-invalid={!!errorFor("topic")}>
            <FieldLabel htmlFor="round-topic">Topic</FieldLabel>
            <CreatableCombobox
              key={state.savedCount ?? 0}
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
        <div className="flex justify-end">
          <Button type="submit" variant={roundCount ? "outline" : "default"} disabled={isPending}>
            <PlusIcon aria-hidden />
            {isPending ? "Adding…" : "Add round"}
          </Button>
        </div>
      </form>
    </section>
  );
}
