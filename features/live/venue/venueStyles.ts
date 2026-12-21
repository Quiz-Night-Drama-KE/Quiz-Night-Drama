import type { VenueView } from "../venueView/venue";

export const formatPin = (pin: string) => `${pin.slice(0, 3)} ${pin.slice(3)}`;
export const plural = (count: number) => (count === 1 ? "" : "s");

export const big =
  "font-display font-extrabold leading-[1.08] tracking-[-0.02em]";
export const eyebrow =
  "font-display text-[clamp(1rem,min(1.6vw,2.56vh),1.4rem)] font-semibold text-(--color-screen-muted)";

export const roundLabel = (round: VenueView["round"]) =>
  round ? `Round ${round.number + 1} – ${round.topic}` : "";
