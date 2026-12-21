import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/inputs/input";
import type { CurrentQuestion } from "@/lib/live/playerView";
import type { AnswerProps } from "./answerTypes";

function placeholderFor(question: CurrentQuestion): string {
  if (question.type !== "range") return "Your answer";
  const unit = question.unit ? ` (${question.unit})` : "";
  return `Your number${unit}`;
}

/** Typed answer or number-range question: a single input, locked in (final) on submit. */
export function TextAnswer({ question, onSave, disabled = false }: Readonly<AnswerProps>) {
  const [text, setText] = useState("");
  return (
    <form
      className="grid gap-2 min-[400px]:flex"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && text.trim()) onSave(text.trim());
      }}
    >
      <Input
        aria-label={`Answer to question ${question.number}`}
        inputMode={question.type === "range" ? "decimal" : undefined}
        placeholder={placeholderFor(question)}
        value={text}
        maxLength={100}
        enterKeyHint="done"
        className="scroll-mb-24"
        onFocus={(event) => {
          // Keep the box and Submit above the phone keyboard once it opens.
          const field = event.currentTarget;
          setTimeout(() => field.scrollIntoView?.({ block: "center", behavior: "smooth" }), 300);
        }}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" disabled={disabled} className="w-full min-[400px]:w-auto">Submit answer</Button>
    </form>
  );
}
