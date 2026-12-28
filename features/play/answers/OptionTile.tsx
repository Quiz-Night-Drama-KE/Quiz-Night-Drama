import { cn } from "@/lib/utils";
import { LETTERS, optionTone } from "./answerTypes";

export function OptionTile({ index, size = "md" }: Readonly<{ index: number; size?: "sm" | "md" }>) {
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
    {" "}
    </>
  );
}
