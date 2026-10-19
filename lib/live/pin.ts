import { randomInt } from "node:crypto";

/** A 6-digit game PIN that doesn't start with 0, so it reads cleanly as "482 913". */
export function generatePin(avoid?: string): string {
  let pin: string;
  do {
    pin = String(randomInt(100000, 1000000));
  } while (pin === avoid);
  return pin;
}

export const formatPin = (pin: string) => `${pin.slice(0, 3)} ${pin.slice(3)}`;
