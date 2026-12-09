import { describe, expect, it } from 'vitest';
import {
  createBarState,
  foldToBars,
  segmentColor,
  segmentCount,
  stepBars,
} from '@/features/miniPlayer/utils/miniSpectrum';

describe('foldToBars', () => {
  it('takes the loudest band in each group, so a narrow peak survives', () => {
    const bands = new Float32Array(8);
    bands[5] = 0.9;
    const out = new Float32Array(4);
    foldToBars(bands, out);
    expect(Array.from(out)).toEqual([0, 0, expect.closeTo(0.9, 5), 0]);
  });

  it('spreads fewer bands than bars without leaving gaps of garbage', () => {
    const out = new Float32Array(4);
    foldToBars(new Float32Array([0.2, 0.4]), out);
    for (const v of out) expect(v).toBeGreaterThanOrEqual(0);
    expect(Math.max(...out)).toBeCloseTo(0.4, 5);
  });

  it('clamps out-of-range input and tolerates empty input', () => {
    const out = new Float32Array(2);
    foldToBars([5, -3], out);
    expect(Array.from(out)).toEqual([1, 0]);
    foldToBars([], out);
    expect(Array.from(out)).toEqual([0, 0]);
  });
});

describe('stepBars', () => {
  it('snaps up to a louder target immediately', () => {
    const st = createBarState(2);
    stepBars(st, [0.8, 0.3], 1 / 30);
    expect(st.bars[0]).toBeCloseTo(0.8, 5);
    expect(st.bars[1]).toBeCloseTo(0.3, 5);
  });

  it('falls gradually, not instantly, when the target drops', () => {
    const st = createBarState(1);
    stepBars(st, [1], 0.033);
    stepBars(st, [0], 0.1);
    expect(st.bars[0]).toBeGreaterThan(0.5);
    expect(st.bars[0]).toBeLessThan(1);
  });

  it('hangs the peak cap before dropping it', () => {
    const st = createBarState(1);
    stepBars(st, [1], 0.033);
    stepBars(st, [0], 0.2); // inside the hold
    expect(st.peaks[0]).toBe(1);
    for (let i = 0; i < 40; i++) stepBars(st, [0], 0.05); // well past the hold
    expect(st.peaks[0]).toBeLessThan(0.5);
  });

  it('reports settled once everything has reached silence', () => {
    const st = createBarState(2);
    stepBars(st, [1, 1], 0.033);
    let moving = true;
    for (let i = 0; i < 200 && moving; i++) moving = stepBars(st, [0, 0], 0.05);
    expect(moving).toBe(false);
    expect(Array.from(st.bars)).toEqual([0, 0]);
  });

  it('ignores a nonsense time step', () => {
    const st = createBarState(1);
    stepBars(st, [0.5], Number.NaN);
    expect(st.bars[0]).toBeCloseTo(0.5, 5);
  });
});

describe('segments', () => {
  it('goes from green at the bottom to red at the top', () => {
    expect(segmentColor(0)).toBe('hsl(120 85% 50%)');
    expect(segmentColor(1)).toBe('hsl(0 85% 50%)');
    expect(segmentColor(-5)).toBe(segmentColor(0));
    expect(segmentColor(9)).toBe(segmentColor(1));
  });

  it('fits whole LED segments into the strip height, at least one', () => {
    expect(segmentCount(28)).toBe(Math.floor((28 + 1) / 3));
    expect(segmentCount(1)).toBe(1);
    expect(segmentCount(0)).toBe(0);
    expect(segmentCount(Number.NaN)).toBe(0);
  });
});
