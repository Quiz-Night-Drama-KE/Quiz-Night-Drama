"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/inputs/toggle-group";
import { cn } from "@/lib/utils";

type PointsToggleProps = {
  teamName: string;
  points: number;
  maxPoints: number;
  disabled: boolean;
  onChange: (points: number) => void;
};

/** A team's mark on a question worth more than 1 point: how many of its points they earned. */
export function PointsToggle({ teamName, points, maxPoints, disabled, onChange }: Readonly<PointsToggleProps>) {
  const choices = Array.from({ length: maxPoints + 1 }, (_, index) => index);
  return (
    <ToggleGroup
      aria-label={`${teamName}: points`}
      value={[String(points)]}
      disabled={disabled}
      onValueChange={(values: string[]) => {
        const next = values.at(-1);
        if (next !== undefined) onChange(Number(next));
      }}
      className="gap-1"
    >
      {choices.map((choice) => (
        <ToggleGroupItem
          key={choice}
          value={String(choice)}
          size="sm"
          aria-label={`${choice} of ${maxPoints} points`}
          className={cn(
            "min-w-9 justify-center rounded-pill border-2 border-ink-200 bg-white text-ink-900 hover:bg-white hover:text-ink-900",
            choice === 0 && "data-pressed:border-danger/30 data-pressed:bg-danger-bg data-pressed:text-danger",
            choice > 0 && choice < maxPoints && "data-pressed:border-warning/30 data-pressed:bg-warning-bg data-pressed:text-warning",
            choice === maxPoints && "data-pressed:border-mint-400 data-pressed:bg-success-bg data-pressed:text-success",
          )}
        >
          {choice}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
