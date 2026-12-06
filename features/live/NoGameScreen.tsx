import { MonitorIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { big } from "./venueStyles";

const STEPS = [
  { id: "open", content: <>On your laptop, open <b className="text-(--color-screen-fg)">Nights</b></> },
  { id: "start", content: <>Press <b className="text-(--color-screen-fg)">Go live</b> on tonight’s quiz</> },
  { id: "join", content: <>The QR code and PIN appear here for teams to join</> },
];

/**
 * The venue screen before a night starts. Laid out like the lobby that replaces it (a framed
 * panel where the QR code will be, a heading and numbered steps), so the TV looks ready, not empty.
 */
export function NoGameScreen() {
  return (
    <div className="grid items-center gap-[clamp(1.5rem,min(4vw,6.4vh),4rem)] min-[860px]:grid-cols-[auto_1fr]">
      <figure className="grid justify-items-center gap-3 justify-self-center">
        <div className="grid aspect-square w-[clamp(180px,min(26vw,41.6vh),340px)] place-items-center rounded-lg border-(length:--outline-width) border-dashed border-(--color-screen-line) bg-(--color-screen-surface)">
          <span className="grid size-[38%] place-items-center rounded-full bg-pink-500 shadow-[0_0_0_6px_var(--color-screen-bg),0_0_0_9px_var(--indigo-700)]">
            <MonitorIcon aria-hidden className="size-1/2 text-indigo-700" />
          </span>
        </div>
        <figcaption className="flex items-center gap-2 font-display text-lg font-semibold text-(--color-screen-muted)">
          <span aria-hidden className="size-2 animate-pulse rounded-full bg-pink-500" />
          Waiting for the host
        </figcaption>
      </figure>
      <div className="grid gap-[clamp(1rem,2.5vh,1.75rem)] max-[859px]:justify-items-center max-[859px]:text-center">
        <h1 className={cn(big, "text-[clamp(2rem,min(4.5vw,7.2vh),4rem)]")}>The quiz starts soon</h1>
        <p className="text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] text-(--color-screen-muted)">No game is running yet. To start one:</p>
        <ol className="grid gap-2.5 text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] text-(--color-screen-muted) max-[859px]:justify-items-start max-[859px]:text-left">
          {STEPS.map((step, index) => (
            <li key={step.id} className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-[clamp(1.75rem,min(2.4vw,3.84vh),2.25rem)] shrink-0 place-items-center rounded-full bg-pink-500 font-display text-[clamp(0.9rem,min(1.2vw,1.92vh),1.1rem)] font-extrabold text-indigo-700"
              >
                {index + 1}
              </span>
              <span>{step.content}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
