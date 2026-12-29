/** Geometry of the coin stage in CSS pixels, shared by the 3D scene and the HTML laid over it. */
export interface StageLayout {
  width: number;
  height: number;
  /** where the coin area starts, below the headline */
  top: number;
  /** where the floor meets the labels */
  floor: number;
  /** left edge of the first column */
  left: number;
  /** full width of all columns; wider than `width` when the rail scrolls */
  contentWidth: number;
  scrollX: number;
  columns: number;
}

export function coinRadius(l: StageLayout): number {
  return Math.min((l.contentWidth / l.columns) * 0.4, 80, (l.floor - l.top) * 0.18);
}

/** The stage shows scores from 40 to 100; anything lower rests at the bottom. */
const SCORE_LOW = 40;

export function yForScore(score: number, l: StageLayout): number {
  const r = coinRadius(l);
  const y100 = l.top + r + 6;
  const y0 = l.floor - r - 14;
  const k = Math.max(0, (score - SCORE_LOW) / (100 - SCORE_LOW));
  return y0 + (y100 - y0) * k;
}

/** Inverse of yForScore, for dragging the gate. */
export function scoreForY(y: number, l: StageLayout): number {
  const y0 = yForScore(SCORE_LOW, l);
  const y100 = yForScore(100, l);
  return SCORE_LOW + ((y - y0) / (y100 - y0)) * (100 - SCORE_LOW);
}
