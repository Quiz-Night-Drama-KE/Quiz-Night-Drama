import { Fragment } from "react";
import { cn } from "@/lib/utils";

/**
 * Text split into words, each in its own clipped line box, so LandingMotion can slide the words up into view
 * as they scroll in. delay (seconds) holds a block back, so a paragraph follows its heading. Without JavaScript (or with reduced motion) it's plain, visible text.
 */
export function RevealWords({ text, className, delay }: Readonly<{ text: string; className?: string; delay?: number }>) {
  return (
    <span data-reveal data-reveal-delay={delay} className={cn("inline", className)}>
      {text.split(" ").map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          {index > 0 && " "}
          <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <span data-reveal-word className="inline-block">
              {word}
            </span>
          </span>
        </Fragment>
      ))}
    </span>
  );
}
