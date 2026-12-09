import { useEffect } from 'react';
import { setLinuxWebkitSmoothScrolling } from '@/lib/api/platformShell';
import { setMiniPlayerAlwaysOnTop, setMiniPlayerDecorations } from '@/lib/api/miniPlayer';
import { useAuthStore } from '@/store/authStore';
import { IS_LINUX, IS_WINDOWS } from '@/lib/util/platform';

/** Window-bound setup effects bundled together:
 *  - Linux WebKitGTK smooth-scroll per-window (re-applies after auth hydrates
 *    so preloaded/hidden mini matches the Settings toggle).
 *  - Always-on-top reapply on mount and on focus: WMs silently drop the
 *    constraint after Hide/Show cycles, so we re-assert it whenever the user
 *    actually brings the window to the foreground. */
export function useMiniWindowSetup(alwaysOnTop: boolean) {
  const miniPlayerCustomTitlebar = useAuthStore(s => s.miniPlayerCustomTitlebar);

  useEffect(() => {
    if (!IS_LINUX) return;
    const apply = () => {
      setLinuxWebkitSmoothScrolling({
        enabled: useAuthStore.getState().linuxWebkitKineticScroll,
      }).catch(() => {});
    };
    apply();
    return useAuthStore.persist.onFinishHydration(() => {
      apply();
    });
  }, []);

  // Windows only: the frame the user chose. The window is built once — before
  // this webview mounts — so the frame is switched on the live window rather
  // than at build time. Subscribing to the value rather than reading it once
  // covers all three moments it can arrive: mount, the persisted store
  // finishing its read, and the user flipping the setting in the main window.
  useEffect(() => {
    if (!IS_WINDOWS) return;
    setMiniPlayerDecorations({ decorations: !miniPlayerCustomTitlebar }).catch(() => {});
  }, [miniPlayerCustomTitlebar]);

  useEffect(() => {
    setMiniPlayerAlwaysOnTop({ onTop: alwaysOnTop }).catch(() => {});
    const reapply = () => {
      if (alwaysOnTop) {
        setMiniPlayerAlwaysOnTop({ onTop: true }).catch(() => {});
      }
    };
    window.addEventListener('focus', reapply);
    return () => window.removeEventListener('focus', reapply);
  }, [alwaysOnTop]);
}
