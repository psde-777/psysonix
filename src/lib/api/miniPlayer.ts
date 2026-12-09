/**
 * Typed facade over the generated mini-player window commands. All are
 * Result-wrapped; the facade re-throws on error so the callers' best-effort
 * `.catch()` / `try` semantics stay unchanged.
 */
import { commands } from '@/generated/bindings';

export async function openMiniPlayer(): Promise<void> {
  const res = await commands.openMiniPlayer();
  if (res.status === 'error') throw new Error(res.error);
}

export async function preloadMiniPlayer(): Promise<void> {
  const res = await commands.preloadMiniPlayer();
  if (res.status === 'error') throw new Error(res.error);
}

export async function closeMiniPlayer(): Promise<void> {
  const res = await commands.closeMiniPlayer();
  if (res.status === 'error') throw new Error(res.error);
}

export async function showMainWindow(): Promise<void> {
  const res = await commands.showMainWindow();
  if (res.status === 'error') throw new Error(res.error);
}

export async function setMiniPlayerAlwaysOnTop(args: { onTop: boolean }): Promise<void> {
  const res = await commands.setMiniPlayerAlwaysOnTop(args.onTop);
  if (res.status === 'error') throw new Error(res.error);
}

export async function setMiniPlayerDecorations(args: { decorations: boolean }): Promise<void> {
  const res = await commands.setMiniPlayerDecorations(args.decorations);
  if (res.status === 'error') throw new Error(res.error);
}

/**
 * Fit the mini player to its content and lock it. Sizes are CSS pixels (the
 * layout's natural size and the viewport's); Rust converts to window pixels
 * using the real window size, so UI scale and display scaling are covered.
 * The window is never user-resizable afterwards.
 */
export async function fitMiniPlayer(args: {
  width: number;
  viewportWidth: number;
  height: number;
  viewportHeight: number;
}): Promise<void> {
  const res = await commands.fitMiniPlayer(
    args.width,
    args.viewportWidth,
    args.height,
    args.viewportHeight,
  );
  if (res.status === 'error') throw new Error(res.error);
}
