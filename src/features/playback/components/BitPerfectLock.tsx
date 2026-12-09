import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/authStore';

interface Props {
  children: ReactNode;
  /** Show the explanation above the dimmed controls (default true). */
  note?: boolean;
}

/**
 * Greys out and disables everything inside it while bit-perfect output
 * (Native Hi-Res Playback) is on.
 *
 * The engine bypasses volume, normalization, EQ, playback speed/pitch, fades and
 * crossfade in that mode, so the controls would otherwise look live while doing
 * nothing. `inert` blocks pointer and keyboard use and hides the subtree from
 * assistive tech; the note says why. The user's values stay stored and apply
 * again when bit-perfect is switched off.
 */
export function BitPerfectLock({ children, note = true }: Props) {
  const { t } = useTranslation();
  const locked = useAuthStore(s => s.enableHiRes);
  if (!locked) return <>{children}</>;
  return (
    <div>
      {note && (
        <div role="status" style={{ marginBottom: '0.6rem', fontSize: 12, color: 'var(--text-muted)' }}>
          {t('settings.bitPerfectBypassed')}
        </div>
      )}
      <div inert style={{ opacity: 0.45 }}>
        {children}
      </div>
    </div>
  );
}
