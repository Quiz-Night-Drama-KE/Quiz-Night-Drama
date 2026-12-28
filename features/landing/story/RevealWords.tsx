import { Fragment } from "react";
import { cn } from "@/lib/utils";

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
