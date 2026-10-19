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
  const saved = question.myAnswer;
  const [text, setText] = useState(typeof saved === "string" ? saved : "");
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
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit">Save</Button>
    </form>
  );
}
