import { beforeEach, describe, expect, it } from 'vitest';
import {
  FIT_MAX_H,
  FIT_MIN_H,
  miniContentHeight,
  miniContentWidth,
  readVisualizerOn,
  toMini,
  VISUALIZER_ON_KEY,
  writeVisualizerOn,
} from '@/features/miniPlayer/utils/miniPlayerHelpers';
import type { Track } from '@/lib/media/trackTypes';

describe('miniPlayerHelpers', () => {
  it('preserves track ownership and artist refs in the mini transport mapper', () => {
    const track: Track = {
      id: 'track-1',
      title: 'Track',
      artist: 'Primary',
      artists: [{ id: 'artist-1', name: 'Primary' }, { id: 'artist-2', name: 'Guest' }],
      artistId: 'artist-1',
      album: 'Album',
      albumId: 'album-1',
      duration: 120,
      serverId: 'srv-owner',
    };

    expect(toMini(track)).toEqual(expect.objectContaining({
      id: 'track-1',
      artistId: 'artist-1',
      serverId: 'srv-owner',
      artists: track.artists,
    }));
  });

  it('keeps a legacy flat credit (no structured artists) intact for the mini to split', () => {
    // Legacy flat track: the bulk initial-sync path stores only the joined
    // artist string plus the primary artistId — no structured `artists` array.
    // The credit reaches the mini flat, where the render-time fallback path
    // (resolveTrackArtistRefs) splits it into individual artist links.
    const track: Track = {
      id: 'track-2',
      title: 'Legacy Track',
      artist: 'Primary feat. Guest',
      artistId: 'artist-1',
      album: 'Album',
      albumId: 'album-1',
      duration: 120,
      serverId: 'srv-owner',
    };

    expect(toMini(track)).toEqual(expect.objectContaining({
      id: 'track-2',
      artist: 'Primary feat. Guest',
      artistId: 'artist-1',
      serverId: 'srv-owner',
    }));
    // No structured performers on the source → the mini transport carries no
    // `artists` array, so the joined string survives for client-side splitting.
    expect(toMini(track).artists).toBeUndefined();
  });
});

describe('miniContentHeight', () => {
  // The real collapsed layout: 26 px titlebar, 10 px padding, 10 px gaps,
  // meta 84, toolbar 45, bottom 58.
  const real = { titlebar: 26, padTop: 10, padBottom: 10, gap: 10, childHeights: [84, 45, 58] };

  it('adds titlebar, padding, gaps and every block, plus one pixel of rounding slack', () => {
    // 26 + 10 + 10 + (2 * 10) + 84 + 45 + 58 = 253, + 1
    expect(miniContentHeight(real)).toBe(254);
  });

  it('is taller than the old fixed 240 px floor, which cropped the controls', () => {
    expect(miniContentHeight(real)!).toBeGreaterThan(240);
  });

  it('grows with the content so scaled fonts are never cropped', () => {
    const scaled = { ...real, childHeights: [96, 52, 66] };
    expect(miniContentHeight(scaled)!).toBeGreaterThan(miniContentHeight(real)!);
  });

  it('rounds fractional measurements up', () => {
    expect(miniContentHeight({ ...real, childHeights: [84.2, 45, 58] })).toBe(255);
  });

  it('returns null when there is nothing to measure yet', () => {
    expect(miniContentHeight({ ...real, childHeights: [0, 0, 0] })).toBeNull();
    expect(miniContentHeight({ ...real, childHeights: [] })).toBeNull();
    expect(miniContentHeight({ ...real, childHeights: [Number.NaN] })).toBeNull();
  });

  it('ignores blocks that are absent (zero height) without breaking the gaps', () => {
    // Two real blocks -> one gap.
    // 26 + 10 + 10 + one gap (10) + 84 + 120 = 260, + 1
    expect(miniContentHeight({ ...real, childHeights: [84, 0, 120] })).toBe(261);
  });

  it('clamps absurd results to sane bounds', () => {
    expect(miniContentHeight({ ...real, childHeights: [5000, 5000, 5000] })).toBe(FIT_MAX_H);
    expect(miniContentHeight({ titlebar: 0, padTop: 0, padBottom: 0, gap: 0, childHeights: [1] })).toBe(FIT_MIN_H);
  });
});

describe('miniContentWidth', () => {
  it('is the toolbar plus the padding around it, with a pixel for rounding', () => {
    // 7 buttons x 30 + 2 separators x 5 + 8 gaps x 6 = 268, plus 2 x 12 padding.
    expect(miniContentWidth(268, 24)).toBe(293);
  });

  it('rounds fractional widths up', () => {
    expect(miniContentWidth(268.2, 24)).toBe(294);
  });

  it('is null when nothing has been measured', () => {
    expect(miniContentWidth(0, 24)).toBeNull();
    expect(miniContentWidth(Number.NaN, 24)).toBeNull();
  });

  it('ignores a nonsense padding rather than shrinking the result', () => {
    expect(miniContentWidth(268, Number.NaN)).toBe(269);
    expect(miniContentWidth(268, -10)).toBe(269);
  });
});

describe('visualizer toggle storage', () => {
  beforeEach(() => localStorage.clear());

  it('is on until the user switches it off', () => {
    expect(readVisualizerOn()).toBe(true);
    writeVisualizerOn(false);
    expect(readVisualizerOn()).toBe(false);
    writeVisualizerOn(true);
    expect(readVisualizerOn()).toBe(true);
  });

  it('uses its own key, not the shared auth store', () => {
    writeVisualizerOn(false);
    expect(localStorage.getItem(VISUALIZER_ON_KEY)).toBe('0');
    expect(localStorage.getItem('psysonic-auth')).toBeNull();
  });
});
