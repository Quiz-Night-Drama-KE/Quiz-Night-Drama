import { cn } from "@/lib/utils";
import { LETTERS, optionTone } from "./answerTypes";

/**
 * The option's letter in its colour tile. On a picked row (filled with the same colour) the tile turns white,
 * so the letter still stands out. The row carries "B. Nairobi" as its name.
 */
export function OptionTile({ index }: Readonly<{ index: number }>) {
  return (
    <span
        aria-hidden
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-md font-display text-lg leading-none font-extrabold group-data-pressed/toggle:bg-white group-data-pressed/toggle:text-ink-900",
          optionTone(index).tile,
        )}
      >
        {LETTERS[index]}
    </span>
  );
}
