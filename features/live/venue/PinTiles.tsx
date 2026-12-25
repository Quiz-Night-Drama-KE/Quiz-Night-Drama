import { formatPin } from "@/lib/format/pin";

/** The PIN as two groups of chunky digit tiles, readable across a room. */
export function PinTiles({ pin }: Readonly<{ pin: string }>) {
  const groups = [
    { id: "first", digits: pin.slice(0, 3) },
    { id: "second", digits: pin.slice(3) },
  ];
  return (
    <p className="flex flex-wrap gap-[clamp(0.75rem,min(2vw,3.2vh),1.5rem)]">
      <span className="sr-only">Game PIN {formatPin(pin)}</span>
      {groups.map((group) => (
        <span
          key={group.id}
          aria-hidden
          className="flex gap-[clamp(0.3rem,min(0.8vw,1.28vh),0.6rem)]"
        >
          {[...group.digits].map((digit, position) => (
            <span
              // A digit's position is its identity: the tiles never reorder.
              key={`${group.id}-${position}`}
              className="grid h-[clamp(3.6rem,min(8vw,12.8vh),6.5rem)] w-[clamp(2.7rem,min(6vw,9.6vh),5rem)] place-items-center rounded-md border-(length:--outline-width) border-(--color-outline) bg-(--color-screen-bg) font-display text-[clamp(2.2rem,min(5.5vw,8.8vh),4.5rem)] leading-none font-extrabold text-(--color-screen-fg) tabular-nums shadow-[0_var(--lift)_0_var(--pink-500)]"
            >
              {digit}
            </span>
          ))}
        </span>
      ))}
    </p>
  );
}
