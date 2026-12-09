import { useEffect, useRef, useState } from 'react';
import { useMiniSpectrum } from '@/features/miniPlayer/hooks/useMiniSpectrum';

interface Props {
  /** The user's on/off choice (persisted), flipped by the toolbar button. */
  enabled: boolean;
  isPlaying: boolean;
}

/** True while the mini window is hidden: it is hidden by script, so poll as well as listen. */
function useMiniWindowHidden(): boolean {
  const [hidden, setHidden] = useState(() => document.hidden || !!window.__psyHidden);
  useEffect(() => {
    const read = () => setHidden(document.hidden || !!window.__psyHidden);
    document.addEventListener('visibilitychange', read);
    const timer = setInterval(read, 500);
    return () => {
      document.removeEventListener('visibilitychange', read);
      clearInterval(timer);
    };
  }, []);
  return hidden;
}

/**
 * A small Winamp-style spectrum panel. It always occupies the same space, on or
 * off, so switching it never changes the player's height; off, it is just an
 * empty dim panel. Animates only while on, playing and the window is visible.
 */
export function MiniSpectrum({ enabled, isPlaying }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hidden = useMiniWindowHidden();
  useMiniSpectrum(canvasRef, enabled && isPlaying && !hidden);

  return (
    <div className={`mini-player__viz${enabled ? '' : ' mini-player__viz--off'}`} aria-hidden>
      {enabled && <canvas ref={canvasRef} className="mini-player__viz-canvas" />}
    </div>
  );
}
