import { useEffect, type RefObject } from 'react';
import { fitMiniPlayer } from '@/lib/api/miniPlayer';
import {
  miniContentHeight,
  miniContentWidth,
  type MiniLayoutMeasure,
} from '@/features/miniPlayer/utils/miniPlayerHelpers';

/** The blocks stacked in `.mini-player`; the queue panel is only there while open. */
const CHILD_SELECTORS = [
  '.mini-player__meta',
  '.mini-player__info',
  '.mini-player__toolbar',
  '.mini-player__bottom',
  '.mini-queue-wrap',
];

function px(value: string): number {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

/** Read the layout's natural sizes from the live DOM. */
function measureMiniLayout(shell: HTMLElement): MiniLayoutMeasure | null {
  const main = shell.querySelector<HTMLElement>('.mini-player');
  if (!main) return null;
  const cs = getComputedStyle(main);
  const titlebar = shell.querySelector<HTMLElement>('.mini-player__titlebar');
  return {
    titlebar: titlebar ? titlebar.getBoundingClientRect().height : 0,
    padTop: px(cs.paddingTop),
    padBottom: px(cs.paddingBottom),
    gap: px(cs.rowGap || cs.gap),
    childHeights: CHILD_SELECTORS.map(sel => {
      const el = main.querySelector<HTMLElement>(`:scope > ${sel}`);
      if (!el) return 0;
      // Margins count: the queue panel's top margin is real height the box omits.
      const ecs = getComputedStyle(el);
      return el.getBoundingClientRect().height + px(ecs.marginTop) + px(ecs.marginBottom);
    }),
  };
}

/** Natural width of the toolbar row plus the horizontal padding around it. */
function measureMiniWidth(shell: HTMLElement): number | null {
  const main = shell.querySelector<HTMLElement>('.mini-player');
  const toolbar = main?.querySelector<HTMLElement>(':scope > .mini-player__toolbar');
  if (!main || !toolbar) return null;
  // Sum the buttons rather than reading scrollWidth: a centred row that is too
  // narrow overflows to both sides and scrollWidth only reports one of them.
  const tcs = getComputedStyle(toolbar);
  const items = Array.from(toolbar.children) as HTMLElement[];
  let natural = px(tcs.columnGap || tcs.gap) * Math.max(0, items.length - 1);
  for (const el of items) {
    const ics = getComputedStyle(el);
    natural += el.getBoundingClientRect().width + px(ics.marginLeft) + px(ics.marginRight);
  }
  const cs = getComputedStyle(main);
  return miniContentWidth(natural, px(cs.paddingLeft) + px(cs.paddingRight));
}

/**
 * Size the mini player window to exactly fit its content and lock it there.
 *
 * One regime, always: the window is never user-resizable, so the controls can
 * never be cropped. The queue is not a different mode, just one more block of
 * fixed height in the content: opening it grows the window downward by that
 * block, closing it shrinks the window back. Width is pinned too.
 *
 * Re-fits when fonts finish loading, when any block changes height (including
 * the queue panel appearing), or when the viewport changes. The CSS-to-window-
 * pixel conversion is done in Rust (see `fit_mini_player`), because a scaled
 * webview makes the two differ.
 */
export function useMiniAutoFit(queueOpen: boolean, shellRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;

    // Skip a fit that would repeat the last one: same content and same viewport.
    let lastKey = '';
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      const width = measureMiniWidth(shell);
      const m = measureMiniLayout(shell);
      const height = m ? miniContentHeight(m) : null;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      if (width === null || height === null || !(viewportWidth > 0) || !(viewportHeight > 0)) return;
      const key = `${width}|${viewportWidth}|${height}|${viewportHeight}`;
      if (key === lastKey) return;
      lastKey = key;
      fitMiniPlayer({ width, viewportWidth, height, viewportHeight }).catch(() => {});
    };

    const raf = requestAnimationFrame(fit);
    void document.fonts?.ready.then(fit).catch(() => {});

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(fit);
      const main = shell.querySelector<HTMLElement>('.mini-player');
      for (const sel of CHILD_SELECTORS) {
        const el = main?.querySelector<HTMLElement>(`:scope > ${sel}`);
        if (el) observer.observe(el);
      }
    }

    // A viewport change (UI scale, display scaling, or our own resize) re-fits;
    // the key above stops that settling into a loop.
    window.addEventListener('resize', fit);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', fit);
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [queueOpen, shellRef]);
}
