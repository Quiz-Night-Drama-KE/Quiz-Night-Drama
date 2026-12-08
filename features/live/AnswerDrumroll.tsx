import { SparklesIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

const DOT_DELAYS = ["0ms", "150ms", "300ms"];

/** The playful wait between a question closing and its answer: "Drumroll, please…" with bouncing dots. */
export function AnswerDrumroll({ size = "screen", className }: Readonly<{ size?: "screen" | "phone"; className?: string }>) {
  const isScreen = size === "screen";
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-[0.6em] justify-self-start rounded-lg bg-butter-400 font-display font-extrabold text-indigo-800 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in-0",
        isScreen
          ? "px-[clamp(1rem,min(2vw,3.2vh),1.8rem)] py-[clamp(0.7rem,1.5vh,1.2rem)] text-[clamp(1.4rem,min(3vw,4.8vh),2.8rem)] shadow-[0_0_0_4px_var(--color-screen-bg),0_0_0_7px_var(--butter-400)]"
          : "w-full justify-center px-4 py-5 text-xl",
        className,
      )}
    >
      <SparklesIcon aria-hidden className="size-[1.1em] motion-safe:animate-spin motion-safe:[animation-duration:2.5s]" />
      Drumroll, please
      <span aria-hidden className="flex items-end gap-[0.15em] pb-[0.15em]">
        {DOT_DELAYS.map((delay) => (
          <span key={delay} className="size-[0.22em] rounded-full bg-current motion-safe:animate-bounce" style={{ animationDelay: delay }} />
        ))}
      </span>
    </div>
  );
}
