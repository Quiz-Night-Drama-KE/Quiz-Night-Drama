"use client";

import { useState } from "react";
import { CheckIcon, FlagIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/form-fields";
import type { PlayerResult } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { flagMark } from "./actions";

const ordinal = (rank: number) => {
  const tens = rank % 100;
  if (tens >= 11 && tens <= 13) return `${rank}th`;
  return `${rank}${["th", "st", "nd", "rd"][rank % 10] ?? "th"}`;
};

/** A mark the team thinks is wrong goes to the host to settle. */
function FlagMark({ questionId }: Readonly<{ questionId: string }>) {
  const [isOpen, setIsOpen] = useState(false);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | string>("idle");
  if (status === "sent") return <p className="text-sm text-ink-600">Flag sent. The host will check it.</p>;
  if (!isOpen) {
    return (
      <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setIsOpen(true)}>
        <FlagIcon aria-hidden /> Flag this mark
      </Button>
    );
  }
  return (
    <form
      className="grid gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setStatus("sending");
        const result = await flagMark(questionId, note);
        setStatus(result.error ?? "sent");
      }}
    >
      <TextareaField id={`flag-${questionId}`} label="What’s wrong with the mark?" maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
      {status !== "idle" && status !== "sending" && <p role="alert" className="text-sm text-danger">{status}</p>}
      <Button type="submit" size="sm" className="justify-self-start" disabled={status === "sending"}>
        Send flag
      </Button>
    </form>
  );
}

/** After each question's leaderboard: right or wrong, the points, the answer and the team's place. */
export function ResultCard({ result }: Readonly<{ result: PlayerResult }>) {
  const isRight = result.points >= result.maxPoints && result.points > 0;
  const isPartial = result.points > 0 && !isRight;
  const heading = !result.answered ? "No answer this time" : isRight ? "Right!" : isPartial ? "Partly right" : "Not this time";
  return (
    <section aria-label="Your result" className="grid gap-3 rounded-md border border-ink-200 bg-white px-4 py-4 text-center motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in-0">
      <span
        aria-hidden
        className={cn("grid size-16 place-items-center justify-self-center rounded-full", result.points > 0 ? "bg-mint-400 text-indigo-800" : "bg-red-50 text-danger")}
      >
        {result.points > 0 ? <CheckIcon className="size-8" /> : <XIcon className="size-8" />}
      </span>
      <h2 className="font-display text-2xl font-extrabold">{heading}</h2>
      <p className="font-bold">
        +{result.points} point{result.points === 1 ? "" : "s"}
      </p>
      <p className="text-sm text-ink-600">
        Answer: <b className="break-words text-ink-900">{result.answer}</b>
      </p>
      <p className="rounded-pill bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700">
        You’re {ordinal(result.rank)} of {result.teamCount} with {result.score} point{result.score === 1 ? "" : "s"}
      </p>
      {result.answered && <FlagMark questionId={result.questionId} />}
    </section>
  );
}
