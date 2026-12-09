import { usePlaybackCoverArt } from '@/cover/usePlaybackCoverArt';
import { usePlaybackTrackCoverRef } from '@/cover/useLibraryCoverRef';
import { useEffect, useRef, useState } from 'react';
import { emit } from '@tauri-apps/api/event';
import { closeMiniPlayer, setMiniPlayerAlwaysOnTop, showMainWindow } from '@/lib/api/miniPlayer';
import { useTranslation } from 'react-i18next';
import { usePlayerStore } from '@/features/playback/store/playerStore';
import { useAuthStore } from '@/store/authStore';
import { IS_LINUX, IS_WINDOWS } from '@/lib/util/platform';
import { registerQueueDragHitTest } from '@/lib/dnd/DragDropContext';
import MiniContextMenu from '@/features/miniPlayer/components/MiniContextMenu';
import type { MiniSyncPayload, MiniControlAction, MiniTrackInfo } from '@/features/miniPlayer/utils/miniPlayerBridge';
import {
  QUEUE_OPEN_KEY,
  readQueueOpen, initialSnapshot, readVisualizerOn, writeVisualizerOn,
} from '@/features/miniPlayer/utils/miniPlayerHelpers';
import { MiniTitlebar } from '@/features/miniPlayer/components/MiniTitlebar';
import { MiniMeta } from '@/features/miniPlayer/components/MiniMeta';
import { MiniFormat } from '@/features/miniPlayer/components/MiniFormat';
import { MiniSpectrum } from '@/features/miniPlayer/components/MiniSpectrum';
import { MiniControls } from '@/features/miniPlayer/components/MiniControls';
import { MiniToolbar } from '@/features/miniPlayer/components/MiniToolbar';
import { MiniQueue } from '@/features/miniPlayer/components/MiniQueue';
import { useMiniVolumePopover } from '@/features/miniPlayer/hooks/useMiniVolumePopover';
import { useMiniCrossfadePopover } from '@/features/miniPlayer/hooks/useMiniCrossfadePopover';
import { useMiniAutoFit } from '@/features/miniPlayer/hooks/useMiniAutoFit';
import { useMiniQueueDrag } from '@/features/miniPlayer/hooks/useMiniQueueDrag';
import { useMiniSync } from '@/features/miniPlayer/hooks/useMiniSync';
import { useMiniWindowSetup } from '@/features/miniPlayer/hooks/useMiniWindowSetup';
import { useMiniKeyboardShortcuts } from '@/features/miniPlayer/hooks/useMiniKeyboardShortcuts';

export default function MiniPlayer() {
  const { t } = useTranslation();
  const [state, setState] = useState<MiniSyncPayload>(() => initialSnapshot());
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(() => {
    const initial = initialSnapshot();
    return initial.track?.duration ?? 0;
  });
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [queueOpen, setQueueOpen] = useState(readQueueOpen);
  const [volume, setVolumeState] = useState(() => initialSnapshot().volume);
  const shellRef = useRef<HTMLDivElement>(null);
  const queueScrollRef = useRef<HTMLDivElement>(null);
  const miniQueueWrapRef = useRef<HTMLDivElement>(null);
  // Linux never has a system frame here; Windows drops it on request. Either
  // way this bar then has to carry the drag region, the title and close.
  const windowsCustomTitlebar = useAuthStore(s => s.miniPlayerCustomTitlebar);
  const [visualizerOn, setVisualizerOnState] = useState(readVisualizerOn);
  const setVisualizerOn = (on: boolean) => {
    setVisualizerOnState(on);
    writeVisualizerOn(on);
  };
  const customChrome = IS_LINUX || (IS_WINDOWS && windowsCustomTitlebar);

  useEffect(() => {
    if (!queueOpen) return;
    const hitTest = (cx: number, cy: number) => {
      const el = miniQueueWrapRef.current;
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
    };
    return registerQueueDragHitTest(hitTest);
  }, [queueOpen]);
  const { volumeOpen, setVolumeOpen, volumePopStyle, volumeBtnRef, volumePopRef } = useMiniVolumePopover();
  const { crossfadeOpen, setCrossfadeOpen, crossfadePopStyle, crossfadeBtnRef, crossfadePopRef } = useMiniCrossfadePopover();

  const {
    isReorderDrag, psyDragFromIdxRef, dropTarget, setDropTarget, dropTargetRef, startDrag,
  } = useMiniQueueDrag({
    queueOpen,
    miniQueueWrapRef,
    queueScrollRef,
    fallbackQueueLen: state.queue.length,
  });

  // ── Context menu state ──
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; track: MiniTrackInfo; index: number } | null>(null);

  useMiniSync({
    onSync: (payload) => {
      setState(payload);
      usePlayerStore.setState({ queueServerId: payload.queueServerId ?? null });
      if (payload.track?.duration) setDuration(payload.track.duration);
      if (typeof payload.volume === 'number') setVolumeState(payload.volume);
    },
    onProgress: (ct, d) => {
      setCurrentTime(ct);
      if (d > 0) setDuration(d);
    },
    onEnded: () => setCurrentTime(0),
  });
  useMiniWindowSetup(alwaysOnTop);
  useMiniAutoFit(queueOpen, shellRef);
  useMiniKeyboardShortcuts();

  const control = (action: MiniControlAction) => emit('mini:control', action).catch(() => {});

  const handleVolumeChange = (v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    emit('mini:set-volume', { value: clamped }).catch(() => {});
  };

  const toggleMute = () => {
    handleVolumeChange(volume === 0 ? 1 : 0);
  };

  const toggleOnTop = async () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    try { await setMiniPlayerAlwaysOnTop({ onTop: next }); } catch { /* ignore: best-effort */ }
  };

  const closeMini = async () => {
    try { await closeMiniPlayer(); } catch { /* ignore: best-effort */ }
  };

  const showMain = () => showMainWindow().catch(() => {});

  // The queue is a panel that appears and disappears. The window follows by
  // re-fitting to its content (see useMiniAutoFit); nothing is sized by hand.
  const toggleQueue = () => {
    const next = !queueOpen;
    setQueueOpen(next);
    try { localStorage.setItem(QUEUE_OPEN_KEY, next ? '1' : '0'); } catch { /* ignore: best-effort */ }
  };

  const jumpTo = (index: number) => emit('mini:jump', { index }).catch(() => {});

  // Auto-scroll the current track into view when the queue expands.
  useEffect(() => {
    if (!queueOpen) return;
    const el = queueScrollRef.current?.querySelector<HTMLElement>('.mini-queue__item--current');
    el?.scrollIntoView({ block: 'nearest' });
    requestAnimationFrame(() => {
      queueScrollRef.current?.dispatchEvent(new Event('scroll', { bubbles: false }));
    });
  }, [queueOpen, state.queueIndex]);

  const { track, isPlaying } = state;
  const miniCoverRef = usePlaybackTrackCoverRef(track ?? undefined);
  const { src: miniCoverSrc, cacheKey: miniCoverKey } = usePlaybackCoverArt(miniCoverRef, 300, {
    ensureOpts: {
      artistName: track?.artist ?? '',
      albumTitle: track?.album ?? '',
      allowExternalAlbum: true,
    },
  });
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="mini-player-shell" ref={shellRef}>
      <MiniTitlebar
        trackTitle={track?.title}
        alwaysOnTop={alwaysOnTop}
        toggleOnTop={toggleOnTop}
        showMain={showMain}
        closeMini={closeMini}
        customChrome={customChrome}
        t={t}
      />

      <div className={`mini-player${queueOpen ? ' mini-player--queue-open' : ''}`}>
        <MiniMeta track={track} miniCoverSrc={miniCoverSrc} miniCoverKey={miniCoverKey} />
        <div className="mini-player__info">
          <MiniFormat format={state.format} />
          <MiniSpectrum enabled={visualizerOn} isPlaying={isPlaying} />
        </div>

        <MiniToolbar
          state={state}
          volume={volume}
          volumeOpen={volumeOpen}
          setVolumeOpen={setVolumeOpen}
          volumeBtnRef={volumeBtnRef}
          volumePopRef={volumePopRef}
          volumePopStyle={volumePopStyle}
          handleVolumeChange={handleVolumeChange}
          toggleMute={toggleMute}
          crossfadeOpen={crossfadeOpen}
          setCrossfadeOpen={setCrossfadeOpen}
          crossfadeBtnRef={crossfadeBtnRef}
          crossfadePopRef={crossfadePopRef}
          crossfadePopStyle={crossfadePopStyle}
          queueOpen={queueOpen}
          toggleQueue={toggleQueue}
          visualizerOn={visualizerOn}
          toggleVisualizer={() => setVisualizerOn(!visualizerOn)}
          t={t}
        />

        <MiniControls
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          progress={progress}
          control={control}
        />

        {queueOpen && (
          <MiniQueue
            state={state}
            miniQueueWrapRef={miniQueueWrapRef}
            queueScrollRef={queueScrollRef}
            isReorderDrag={isReorderDrag}
            psyDragFromIdxRef={psyDragFromIdxRef}
            dropTarget={dropTarget}
            setDropTarget={setDropTarget}
            dropTargetRef={dropTargetRef}
            startDrag={startDrag}
            ctxIndex={ctxMenu?.index ?? null}
            setCtxMenu={setCtxMenu}
            jumpTo={jumpTo}
            t={t}
          />
        )}

        {ctxMenu && (
          <MiniContextMenu
            x={ctxMenu.x}
            y={ctxMenu.y}
            track={ctxMenu.track}
            index={ctxMenu.index}
            onClose={() => setCtxMenu(null)}
          />
        )}
      </div>
    </div>
  );
}
