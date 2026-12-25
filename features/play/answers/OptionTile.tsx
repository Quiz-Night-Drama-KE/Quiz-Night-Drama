import { cn } from "@/lib/utils";
import { LETTERS, optionTone } from "./answerTypes";

/**
 * The option's letter in its colour tile. On a picked row (filled with the same colour) the tile turns white,
 * so the letter still stands out. The row carries "B. Nairobi" as its name.
 */
export function OptionTile({ index, size = "md" }: Readonly<{ index: number; /** sm: the host's preview of a check-in. */ size?: "sm" | "md" }>) {
  return (
    <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center rounded-[22%] font-display leading-none font-extrabold group-data-pressed/toggle:bg-white group-data-pressed/toggle:text-ink-900",
          size === "sm" ? "size-6 text-sm" : "size-9 text-lg",
          optionTone(index).tile,
        )}
      >
        {LETTERS[index]}
    </span>
  );
}
