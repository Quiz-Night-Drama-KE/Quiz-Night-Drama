import { randomInt } from "node:crypto";

export function generatePin(avoid?: string): string {
  let pin: string;
  do {
    pin = String(randomInt(100000, 1000000));
  } while (pin === avoid);
  return pin;
}
