import { useEffect, type RefObject } from 'react';
import { listen } from '@tauri-apps/api/event';
import { audioSpectrumSetActive } from '@/lib/api/audio';
import {
  applyPayload,
  createFrame,
  type SpectrumPayload,
} from '@/features/visualizer/utils/spectrumFrame';
import {
  MINI_BAR_COUNT,
  createBarState,
  drawWinampBars,
  foldToBars,
  stepBars,
} from '@/features/miniPlayer/utils/miniSpectrum';

/** Name this window gives the engine, so releasing the feed here can never stop the main window's. */
export const MINI_SPECTRUM_CONSUMER = 'mini';
/** Frames per second asked of the engine, and the draw rate: a strip this small needs no more. */
const FEED_FPS = 30;
const FEED_RESPONSIVENESS = 0.8;
/** No frame for this long means the engine has gone quiet: let the bars fall. */
const STALE_MS = 400;

/**
 * Draw the engine's spectrum into `canvasRef` while `active`.
 *
 * Everything runs only while `active`: the `audio:spectrum` listener, the draw
 * loop and the engine's FFT task (requested as the `'mini'` consumer). When
 * `active` turns false (toggled off, paused, window hidden) all of it is torn
 * down, so a hidden or switched-off strip costs nothing.
 *
 * The tap behind this is read-only on the audio samples, so it is safe with
 * bit-perfect playback.
 */
export function useMiniSpectrum(canvasRef: RefObject<HTMLCanvasElement | null>, active: boolean): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let unlisten: (() => void) | null = null;
    const frame = createFrame();
    const state = createBarState(MINI_BAR_COUNT);
    const targets = new Float32Array(MINI_BAR_COUNT);
    let lastFrameAt = 0;
    let lastDrawAt = 0;
    let raf = 0;

    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    sizeCanvas();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sizeCanvas) : null;
    observer?.observe(canvas);

    void listen<SpectrumPayload>('audio:spectrum', e => {
      if (cancelled) return;
      if (applyPayload(frame, e.payload)) {
        foldToBars(frame.bands, targets);
        lastFrameAt = performance.now();
      }
    }).then(fn => {
      if (cancelled) fn();
      else unlisten = fn;
    }).catch(() => {});

    audioSpectrumSetActive({
      active: true,
      fps: FEED_FPS,
      responsiveness: FEED_RESPONSIVENESS,
      consumer: MINI_SPECTRUM_CONSUMER,
    }).catch(() => {});

    const tick = (now: number) => {
      if (cancelled) return;
      raf = requestAnimationFrame(tick);
      if (now - lastDrawAt < 1000 / FEED_FPS - 2) return;
      const dt = lastDrawAt ? (now - lastDrawAt) / 1000 : 1 / FEED_FPS;
      lastDrawAt = now;
      if (now - lastFrameAt > STALE_MS) targets.fill(0);
      stepBars(state, targets, dt);
      drawWinampBars(ctx, canvas.clientWidth, canvas.clientHeight, state);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      unlisten?.();
      audioSpectrumSetActive({ active: false, consumer: MINI_SPECTRUM_CONSUMER }).catch(() => {});
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, canvasRef]);
}
