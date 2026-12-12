import React from 'react';

interface Props {
  className?: string;
  style?: React.CSSProperties;
  /**
   * When multiple wordmarks exist in one document, pass a unique suffix so
   * gradient ids do not collide (default remains `psysonicGrad` for all other call sites).
   */
  gradientIdSuffix?: string;
}

/**
 * PsysoniX text wordmark. Keeps the viewBox of the original Psysonic logo so every
 * call site (sidebar, login, recap, exported cards) keeps its size, and the same
 * gradient stops, which the album-card export swaps for a flat colour. A system font
 * stack is used because the exported card is rasterised without web fonts.
 */
export default function PsysonicLogo({ className, style, gradientIdSuffix }: Props) {
  const gradId =
    gradientIdSuffix != null && gradientIdSuffix !== ''
      ? `psysonicGrad-${gradientIdSuffix.replace(/:/g, '')}`
      : 'psysonicGrad';
  return (
    <svg viewBox="0 0 594.45007 134.93138" xmlns="http://www.w3.org/2000/svg" style={style} className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--logo-color-start, var(--accent))" />
          <stop offset="100%" stopColor="var(--logo-color-end, var(--accent-2))" />
        </linearGradient>
      </defs>
      <text
        x="297.2"
        y="99"
        textAnchor="middle"
        textLength="560"
        lengthAdjust="spacingAndGlyphs"
        fill={`url(#${gradId})`}
        fontFamily="'Poppins', 'Inter', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif"
        fontSize="104"
        fontWeight="800"
      >
        PsysoniX
      </text>
    </svg>
  );
}
