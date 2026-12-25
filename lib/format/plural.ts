/** "1 question", "2 questions". */
export const plural = (count: number, noun: string): string => `${count} ${noun}${pluralSuffix(count)}`;

/** The "s" on its own, for when the number and the noun are apart. */
export const pluralSuffix = (count: number): string => (count === 1 ? "" : "s");
