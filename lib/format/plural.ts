export const plural = (count: number, noun: string): string => `${count} ${noun}${pluralSuffix(count)}`;

export const pluralSuffix = (count: number): string => (count === 1 ? "" : "s");
