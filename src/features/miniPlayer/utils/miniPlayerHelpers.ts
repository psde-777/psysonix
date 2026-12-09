import { usePlayerStore } from '@/features/playback/store/playerStore';
import { resolveQueueTrack } from '@/features/playback/store/queueTrackView';
import type { MiniSyncPayload } from '@/features/miniPlayer/utils/miniPlayerBridge';
import { miniFormatText, toMini } from '@/features/miniPlayer/utils/miniTrackInfo';

export { toMini } from '@/features/miniPlayer/utils/miniTrackInfo';

/** Half-width of the mini initial-snapshot queue window (matches the bridge). */
const MINI_SNAPSHOT_HALF = 100;

// Persist whether the queue panel was open so the next launch restores the same
// state. localStorage of the mini webview (shared across mini sessions,
// separate from the main store).
export const QUEUE_OPEN_KEY = 'psysonic_mini_queue_open';

// Whether the spectrum strip is shown. Owned by the mini webview alone, in its
// own key: the main window never reads it, and keeping it out of the shared
// auth store means the main window's next save can't write a stale value back.
export const VISUALIZER_ON_KEY = 'psysonic_mini_viz';
/** On unless the user switched it off. */
export function readVisualizerOn(): boolean {
  try { return localStorage.getItem(VISUALIZER_ON_KEY) !== '0'; } catch { return true; }
}
export function writeVisualizerOn(on: boolean): void {
  try { localStorage.setItem(VISUALIZER_ON_KEY, on ? '1' : '0'); } catch { /* ignore: best-effort */ }
}
export function readQueueOpen(): boolean {
  try { return localStorage.getItem(QUEUE_OPEN_KEY) === '1'; } catch { return false; }
}

/**
 * Hydrate from the persisted playerStore so initial paint shows real content
 * instead of "—" while we wait for the mini:sync event from the main window.
 * The persisted state covers the cold-start window (webview boot + bundle).
 */
export function initialSnapshot(): MiniSyncPayload {
  try {
    const s = usePlayerStore.getState();
    // Thin-state: resolve a window around the index (resolver cache →
    // placeholder), remapping queueIndex like the live bridge snapshot.
    const idx = s.queueIndex ?? 0;
    const start = Math.max(0, idx - MINI_SNAPSHOT_HALF);
    const windowed = (s.queueItems ?? [])
      .slice(start, idx + MINI_SNAPSHOT_HALF + 1)
      .map(r => resolveQueueTrack(r));
    return {
      track: s.currentTrack ? toMini(s.currentTrack) : null,
      format: miniFormatText(s.currentTrack, null),
      queue: windowed.map(toMini),
      queueIndex: idx - start,
      queueServerId: s.queueServerId ?? null,
      isPlaying: s.isPlaying,
      volume: s.volume ?? 1,
      gaplessEnabled: false,
      crossfadeEnabled: false,
      crossfadeSecs: 3,
      crossfadeTrimSilence: false,
      infiniteQueueEnabled: false,
      isMobile: false,
      hub: null,
    };
  } catch {
    return {
      track: null, queue: [], queueIndex: 0, queueServerId: null, isPlaying: false,
      volume: 1, gaplessEnabled: false, crossfadeEnabled: false,
      crossfadeSecs: 3, crossfadeTrimSilence: false,
      infiniteQueueEnabled: false, isMobile: false, hub: null,
    };
  }
}

/** What the mini player's layout needs, in CSS pixels. */
export interface MiniLayoutMeasure {
  /** In-page titlebar (0 when the OS draws the frame). */
  titlebar: number;
  /** Vertical padding of `.mini-player`. */
  padTop: number;
  padBottom: number;
  /** Row gap of `.mini-player`. */
  gap: number;
  /** Natural heights of its children (margins included): meta, info row, toolbar, controls, queue panel. */
  childHeights: number[];
}

/**
 * Window width, in CSS pixels, the layout needs: the toolbar's natural width
 * (its widest row) plus the horizontal padding around it. `null` when there is
 * nothing to measure yet.
 *
 * The toolbar is the widest row: 7 buttons, 2 separators and the gaps between
 * them come to ~268 CSS px, more than a 340 px window leaves once the page is
 * scaled, which is what clipped its outer buttons.
 */
export function miniContentWidth(toolbarWidth: number, padX: number): number | null {
  if (!Number.isFinite(toolbarWidth) || toolbarWidth <= 0) return null;
  const total = toolbarWidth + (Number.isFinite(padX) && padX > 0 ? padX : 0);
  // One extra pixel absorbs sub-pixel rounding, as for the height.
  return Math.ceil(total) + 1;
}

/** Sanity bounds so a broken measurement can never make a silly window. */
export const FIT_MIN_H = 200;
/** Generous enough for the player plus the open queue panel. */
export const FIT_MAX_H = 900;

/**
 * Window height that exactly fits the layout (the player, plus the queue panel
 * while it is open), or `null` when there is nothing to measure yet (no layout,
 * e.g. before first paint).
 *
 * The window used to be sized by hand: a hard-coded 260 px collapsed, and a
 * user-resizable window with a fixed floor when the queue was open. Any font or
 * DPI scaling, or a drag, pushed the bottom playback controls out of view.
 */
export function miniContentHeight(m: MiniLayoutMeasure): number | null {
  const children = m.childHeights.filter(h => Number.isFinite(h) && h > 0);
  if (children.length === 0) return null;
  const gaps = m.gap * (children.length - 1);
  const total = m.titlebar + m.padTop + m.padBottom + gaps + children.reduce((a, b) => a + b, 0);
  if (!Number.isFinite(total) || total <= 0) return null;
  // One extra pixel absorbs sub-pixel rounding so nothing is shaved off.
  return Math.min(FIT_MAX_H, Math.max(FIT_MIN_H, Math.ceil(total) + 1));
}
