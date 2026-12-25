/** Lowercase, strip accents and punctuation, and collapse spaces. Any script's letters, digits and emoji are kept. */
export function normalizeText(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\p{Extended_Pictographic}]+/gu, " ")
    .trim();
}

/** normalizeText, then drop a leading "the", "a" or "an". */
export function normalizeAnswer(value: unknown): string {
  return normalizeText(value).replace(/^(the|a|an) /, "");
}

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
};

/**
 * Read the number in typed text: "1,200", " 42 ", "3 counties", "about 47", or a word up to twenty ("three counties").
 * The first number wins, so "47 counties in 2013" reads 47.
 */
export function parseNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const text = String(value ?? "").replace(/(\d),(?=\d{3}\b)/g, "$1");
  const digits = text.match(/-?\d+(\.\d+)?/);
  if (digits) return parseFloat(digits[0]);
  const word = normalizeText(text).split(" ").find((part) => part in NUMBER_WORDS);
  return word === undefined ? null : NUMBER_WORDS[word];
}

/** Levenshtein distance: the number of single-character edits between two strings. */
export function editDistance(a: string, b: string): number {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}
