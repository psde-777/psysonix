/**
 * Pure helpers for the mini player's small Winamp-style spectrum strip: fold
 * the engine's 128 log-spaced bands into a few chunky bars, move them the way
 * an old-school analyser does (snap up, fall down; a peak cap that hangs, then
 * drops), and draw them as stacked LED segments. No React, no Tauri.
 */

/** Number of bars: few and chunky suits the small 80 px panel (Winamp's classic analyser had 19). */
export const MINI_BAR_COUNT = 16;

/** Bars fall this much of full scale per second. */
const BAR_FALL_PER_SEC = 1.6;
/** A peak cap hangs this long before it starts dropping. */
const PEAK_HOLD_SECS = 0.45;
const PEAK_FALL_PER_SEC = 0.9;

/** One LED segment is this tall, plus the gap under it (CSS px). */
export const SEGMENT_H = 2;
export const SEGMENT_GAP = 1;
const BAR_GAP = 2;

/**
 * Fold `bands` (0..1, log-spaced low→high) into `out.length` bars, taking the
 * loudest band in each group so a narrow peak is not averaged away.
 */
export function foldToBars(bands: ArrayLike<number>, out: Float32Array): void {
  const n = out.length;
  const m = bands.length;
  if (n === 0) return;
  if (m === 0) {
    out.fill(0);
    return;
  }
  for (let i = 0; i < n; i++) {
    const lo = Math.floor((i * m) / n);
    const hi = Math.max(lo + 1, Math.floor(((i + 1) * m) / n));
    let peak = 0;
    for (let j = lo; j < Math.min(hi, m); j++) {
      const v = bands[j] ?? 0;
      if (v > peak) peak = v;
    }
    out[i] = peak > 1 ? 1 : peak < 0 ? 0 : peak;
  }
}

/** Mutable animation state for the bars. */
export interface BarState {
  bars: Float32Array;
  peaks: Float32Array;
  /** Seconds each peak cap still has left to hang. */
  holds: Float32Array;
}

export function createBarState(count = MINI_BAR_COUNT): BarState {
  return {
    bars: new Float32Array(count),
    peaks: new Float32Array(count),
    holds: new Float32Array(count),
  };
}

/**
 * Advance the animation by `dtSeconds` towards `targets`. Returns `true` while
 * anything is still moving, so the caller can stop drawing once it has settled.
 */
export function stepBars(state: BarState, targets: ArrayLike<number>, dtSeconds: number): boolean {
  const dt = Number.isFinite(dtSeconds) ? Math.max(0, Math.min(0.5, dtSeconds)) : 0;
  let moving = false;
  for (let i = 0; i < state.bars.length; i++) {
    const target = targets[i] ?? 0;
    const current = state.bars[i] ?? 0;
    // Snap up, fall down: an analyser that lags on the attack looks dead.
    const next = target >= current ? target : Math.max(target, current - BAR_FALL_PER_SEC * dt);
    state.bars[i] = next;

    const peak = state.peaks[i] ?? 0;
    if (next >= peak) {
      state.peaks[i] = next;
      state.holds[i] = PEAK_HOLD_SECS;
    } else if ((state.holds[i] ?? 0) > 0) {
      state.holds[i] = Math.max(0, (state.holds[i] ?? 0) - dt);
    } else {
      state.peaks[i] = Math.max(next, peak - PEAK_FALL_PER_SEC * dt);
    }

    if (next > 0.001 || (state.peaks[i] ?? 0) > 0.001 || next !== target) moving = true;
  }
  return moving;
}

/** Winamp green at the bottom, through yellow, to red at the top (`f` is 0..1). */
export function segmentColor(f: number): string {
  const k = f <= 0 ? 0 : f >= 1 ? 1 : f;
  return `hsl(${Math.round(120 - 120 * k)} 85% 50%)`;
}

/** How many LED segments fit in `heightPx`. */
export function segmentCount(heightPx: number): number {
  if (!Number.isFinite(heightPx) || heightPx <= 0) return 0;
  return Math.max(1, Math.floor((heightPx + SEGMENT_GAP) / (SEGMENT_H + SEGMENT_GAP)));
}

/** Draw the bars as stacked LED segments with a peak cap. Sizes are CSS px. */
export function drawWinampBars(
  ctx: CanvasRenderingContext2D,
  widthPx: number,
  heightPx: number,
  state: BarState,
): void {
  ctx.clearRect(0, 0, widthPx, heightPx);
  const n = state.bars.length;
  const segs = segmentCount(heightPx);
  if (n === 0 || segs === 0 || widthPx <= 0) return;

  const barW = Math.max(1, (widthPx - BAR_GAP * (n - 1)) / n);
  const step = SEGMENT_H + SEGMENT_GAP;
  for (let i = 0; i < n; i++) {
    const x = i * (barW + BAR_GAP);
    const lit = Math.round((state.bars[i] ?? 0) * segs);
    for (let s = 0; s < lit; s++) {
      ctx.fillStyle = segmentColor((s + 0.5) / segs);
      ctx.fillRect(x, heightPx - (s + 1) * step + SEGMENT_GAP, barW, SEGMENT_H);
    }
    const cap = Math.round((state.peaks[i] ?? 0) * segs);
    if (cap > lit && cap > 0) {
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(x, heightPx - cap * step + SEGMENT_GAP, barW, SEGMENT_H);
    }
  }
}
