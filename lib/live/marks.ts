export type Mark = {
  autoCorrect: boolean | null;
  override: boolean | null;
  /** Questions worth more than 1 (music asking for song and artist): automatic and host points. */
  autoPoints?: number | null;
  overridePoints?: number | null;
  /** What the question is worth; 1 unless said otherwise. */
  maxPoints?: number;
};

/**
 * An answer's points, the same rule as private.answer_points in the database: the host's points,
 * else the host's right/wrong (full or nothing), else the automatic points, else 1 if automatically right.
 */
export function pointsFor(mark: Mark | undefined): number {
  if (!mark) return 0;
  if (mark.overridePoints != null) return mark.overridePoints;
  if (mark.override != null) return mark.override ? (mark.maxPoints ?? 1) : 0;
  if (mark.autoPoints != null) return mark.autoPoints;
  return mark.autoCorrect ? 1 : 0;
}

/** Fully right: every point the question is worth. Unmarked counts as wrong. */
export function isMarkedCorrect(mark: Mark | undefined): boolean {
  return !!mark && pointsFor(mark) >= (mark.maxPoints ?? 1);
}
