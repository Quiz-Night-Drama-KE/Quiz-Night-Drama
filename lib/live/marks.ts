export type Mark = {
  autoCorrect: boolean | null;
  override: boolean | null;
  autoPoints?: number | null;
  overridePoints?: number | null;
  maxPoints?: number;
};

export function pointsFor(mark: Mark | undefined): number {
  if (!mark) return 0;
  if (mark.overridePoints != null) return mark.overridePoints;
  if (mark.override != null) return mark.override ? (mark.maxPoints ?? 1) : 0;
  if (mark.autoPoints != null) return mark.autoPoints;
  return mark.autoCorrect ? 1 : 0;
}

export function isMarkedCorrect(mark: Mark | undefined): boolean {
  return !!mark && pointsFor(mark) >= (mark.maxPoints ?? 1);
}
