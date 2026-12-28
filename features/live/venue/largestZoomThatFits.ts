export const SMALLEST_ZOOM = 0.7;
const SEARCH_STEPS = 6;

export function largestZoomThatFits(fitsAt: (zoom: number) => boolean): { zoom: number; fits: boolean } {
  if (fitsAt(1)) return { zoom: 1, fits: true };
  if (!fitsAt(SMALLEST_ZOOM)) return { zoom: SMALLEST_ZOOM, fits: false };
  let fitting = SMALLEST_ZOOM;
  let tooBig = 1;
  for (let step = 0; step < SEARCH_STEPS; step++) {
    const middle = (fitting + tooBig) / 2;
    if (fitsAt(middle)) fitting = middle;
    else tooBig = middle;
  }
  return { zoom: fitting, fits: true };
}
