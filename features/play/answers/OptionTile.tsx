import { cn } from "@/lib/utils";
import { LETTERS, optionTone } from "./answerTypes";

/**
 * The option's letter in its colour tile. On a picked row (filled with the same colour) the tile turns white,
 * so the letter still stands out. The row takes its name from what it shows: the letter, a full stop only
 * screen readers hear, then the option, so "B. Nairobi" (voice control matches the visible words).
 */
export function OptionTile({ index, size = "md" }: Readonly<{ index: number; /** sm: the host's preview of a check-in. */ size?: "sm" | "md" }>) {
  return (
    <>
    <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full border-2 border-ink-900 font-display leading-none font-extrabold group-data-pressed/toggle:bg-white group-data-pressed/toggle:text-ink-900",
          size === "sm" ? "size-6 text-sm" : "size-10 text-lg",
          optionTone(index).tile,
        )}
      >
        {LETTERS[index]}
        <span className="sr-only">.</span>
    </span>
    {/* A space between the letter and the option text, so the name reads "B. Nairobi". */}
    {" "}
    </>
  );
}
