import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/features/auth/FormMessage";

type Props = { onFlag: (note: string) => Promise<string | undefined>; onDone: () => void };

/** The note a team sends with a flagged mark; closes on success or cancel. */
export function FlagForm({ onFlag, onDone }: Readonly<Props>) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const failure = await onFlag(note);
          if (failure) setError(failure);
          else onDone();
        });
      }}
    >
      <Input aria-label="What’s wrong with the mark?" placeholder="What’s wrong with the mark?" maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
      <FormMessage>{error}</FormMessage>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={isPending}>
          Send flag
        </Button>
      </div>
    </form>
  );
}
