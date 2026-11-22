import { CheckIcon, FlagIcon, XIcon } from "@/components/icons";
import { useState } from "react";
import { Chip } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { MarkedQuestion } from "@/lib/live/playerView";
import { cn } from "@/lib/utils";
import { FlagForm } from "./FlagForm";

type Dispute = NonNullable<MarkedQuestion["dispute"]>;

const DISPUTE_CHIPS: Record<Dispute["status"], { variant: "success" | "warning" | "default"; label: string }> = {
  open: { variant: "warning", label: "Flag sent" },
  awarded: { variant: "success", label: "Point awarded" },
  kept: { variant: "default", label: "Mark kept" },
};

function DisputeStatus({ dispute }: Readonly<{ dispute: Dispute }>) {
  const chip = DISPUTE_CHIPS[dispute.status];
  return (
    <p className="text-sm">
      <Chip variant={chip.variant}>{chip.label}</Chip>
      {dispute.reply && <span className="ml-2">Host: {dispute.reply}</span>}
    </p>
  );
}

function FlagAction({ onFlag }: Readonly<{ onFlag: (note: string) => Promise<string | undefined> }>) {
  const [isFlagging, setIsFlagging] = useState(false);
  if (isFlagging) return <FlagForm onFlag={onFlag} onDone={() => setIsFlagging(false)} />;
  return (
    <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setIsFlagging(true)}>
      <FlagIcon aria-hidden />
      Flag this mark
    </Button>
  );
}

/** One marked question: the team's answer, right or wrong, and a way to flag a wrong mark. */
export function MarkedItem({ item, onFlag }: Readonly<{ item: MarkedQuestion; onFlag: (note: string) => Promise<string | undefined> }>) {
  // A music question naming song and artist can earn 1 of its 2 points.
  const isPartlyRight = !item.isCorrect && item.points > 0;
  return (
    <li className={cn("grid gap-1.5 rounded-md border bg-white px-3.5 py-3", item.isCorrect ? "border-mint-400 bg-mint-50" : isPartlyRight ? "border-warning/30" : "border-danger/30")}>
      <p className="font-bold">
        {item.number}. {item.text}
      </p>
      <div className="flex items-center justify-between gap-2 text-[0.92rem]">
        <span>{item.myAnswer}</span>
        {isPartlyRight ? (
          <Chip variant="warning">
            {item.points} of {item.maxPoints} points
          </Chip>
        ) : (
          <Chip variant={item.isCorrect ? "success" : "destructive"}>
            {item.isCorrect ? <CheckIcon aria-hidden /> : <XIcon aria-hidden />}
            {item.isCorrect ? "Right" : "Wrong"}
          </Chip>
        )}
      </div>
      {!item.isCorrect && <p className="text-sm text-ink-600">Answer: {item.correctAnswer}</p>}
      {item.dispute && <DisputeStatus dispute={item.dispute} />}
      {!item.dispute && !item.isCorrect && <FlagAction onFlag={onFlag} />}
    </li>
  );
}
