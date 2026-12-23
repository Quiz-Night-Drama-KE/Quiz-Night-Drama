import { useState } from "react";
import { Input } from "@/components/ui/inputs/input";
import type { CurrentQuestion } from "@/lib/live/playerView";
import type { AnswerProps } from "./answerTypes";
import { LockItIn } from "./LockItIn";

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
      className="grid gap-2"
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
        className="h-(--control-height) scroll-mb-24 text-lg"
        onFocus={(event) => {
          // Keep the box and Submit above the phone keyboard once it opens.
          const field = event.currentTarget;
          setTimeout(() => field.scrollIntoView?.({ block: "center", behavior: "smooth" }), 300);
        }}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
      />
      <LockItIn type="submit" disabled={disabled} />
    </form>
  );
}
