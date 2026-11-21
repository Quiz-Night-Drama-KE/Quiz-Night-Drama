import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CurrentQuestion } from "@/lib/live/playerView";
import type { AnswerProps } from "./answerTypes";

function placeholderFor(question: CurrentQuestion): string {
  if (question.type !== "range") return "Your answer";
  const unit = question.unit ? ` (${question.unit})` : "";
  return `Your number${unit}`;
}

/** Typed answer or number-range question: a single input saved on submit. */
export function TextAnswer({ question, onSave }: Readonly<AnswerProps>) {
  const saved = typeof question.myAnswer === "string" ? question.myAnswer : "";
  const [text, setText] = useState(saved);
  const [lastSaved, setLastSaved] = useState(saved);
  // A teammate or a retry changed the saved answer: show it, unless this phone has unsaved typing.
  if (saved !== lastSaved) {
    setLastSaved(saved);
    if (text === lastSaved) setText(saved);
  }
  const isSaved = saved !== "" && text.trim() === saved;
  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(text);
      }}
    >
      <Input
        aria-label={`Answer to question ${question.number}`}
        inputMode={question.type === "range" ? "decimal" : undefined}
        placeholder={placeholderFor(question)}
        value={text}
        maxLength={100}
        enterKeyHint="done"
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" variant={isSaved ? "outline" : "default"}>
        {isSaved ? "Saved" : "Save"}
      </Button>
    </form>
  );
}
