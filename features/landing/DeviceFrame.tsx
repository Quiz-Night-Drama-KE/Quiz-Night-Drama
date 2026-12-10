import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Screenshot } from "./screenshots";

type FrameProps = Readonly<{ shot: Screenshot; className?: string; priority?: boolean; sizes: string }>;

/** The screenshot, or until it's captured, a plain screen naming what will be there. */
function Screen({ shot, priority, sizes, className }: FrameProps) {
  if (!shot.src) {
    return (
      <div
        role="img"
        aria-label={shot.alt}
        className={cn("grid place-items-center bg-ink-50 p-4 text-center text-sm text-ink-600", className)}
        style={{ aspectRatio: `${shot.width} / ${shot.height}` }}
      >
        Screenshot to come
      </div>
    );
  }
  return (
    <Image
      src={shot.src}
      alt={shot.alt}
      width={shot.width}
      height={shot.height}
      priority={priority}
      sizes={sizes}
      className={cn("block h-auto w-full", className)}
    />
  );
}

/** A phone: ink bezel, rounded like the real thing, screen inset. */
export function PhoneFrame({ className, ...props }: FrameProps) {
  return (
    <div className={cn("rounded-[2rem] border-(length:--outline-width) border-ink-900 bg-ink-900 p-1.5 shadow-overlay", className)}>
      <Screen {...props} className="rounded-[1.55rem] overflow-hidden" />
    </div>
  );
}

/** The venue screen: a TV with an ink bezel and a short stand. */
export function TvFrame({ className, ...props }: FrameProps) {
  return (
    <div className={cn("grid justify-items-center", className)}>
      <div className="w-full rounded-lg border-(length:--outline-width) border-ink-900 bg-ink-900 p-1.5 shadow-overlay">
        <Screen {...props} className="rounded-md overflow-hidden" />
      </div>
      <div aria-hidden className="h-3 w-[14%] bg-ink-900" />
      <div aria-hidden className="h-1.5 w-[30%] rounded-t-md bg-ink-900" />
    </div>
  );
}

/** A browser window, for the host's planning screens on a laptop. */
export function BrowserFrame({ className, ...props }: FrameProps) {
  return (
    <div className={cn("overflow-hidden rounded-lg border-(length:--outline-width) border-ink-900 bg-white shadow-overlay", className)}>
      <div aria-hidden className="h-6 border-b-2 border-ink-900 bg-ink-100" />
      <Screen {...props} />
    </div>
  );
}
