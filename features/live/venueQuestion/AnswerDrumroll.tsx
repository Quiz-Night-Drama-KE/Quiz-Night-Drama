import { SparklesIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

const DOT_DELAYS = ["0ms", "150ms", "300ms"];

/**
 * The playful wait between the host revealing an answer and it appearing: "Drumroll, please…" with bouncing dots.
 * The venue screen and the phones both play it, so everyone sees the answer at the same moment.
 */
export function AnswerDrumroll({ className }: Readonly<{ className?: string }>) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-[0.6em] justify-self-start rounded-2xl border-(length:--outline-width) border-ink-900 bg-butter-200 font-display font-extrabold text-ink-900 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:fade-in-0",
        "px-[clamp(1rem,min(2vw,3.2vh),1.8rem)] py-[clamp(0.7rem,1.5vh,1.2rem)] text-[clamp(1.4rem,min(3vw,4.8vh),2.8rem)] shadow-[0_6px_0_var(--ink-900)]",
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
