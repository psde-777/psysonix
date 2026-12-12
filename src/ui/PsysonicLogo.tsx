import React from 'react';

interface Props {
  className?: string;
  style?: React.CSSProperties;
  /** Kept for call-site compatibility; the wordmark no longer uses a gradient. */
  gradientIdSuffix?: string;
}

/**
 * PsysoniX wordmark (lettering from branding/wordmark.svg). The P and X keep the
 * brand cyan and magenta; the middle letters follow the theme text colour
 * (`--logo-text`, falling back to `--text-primary`) so they stay readable on light
 * themes. The album-card export swaps that token for a flat colour.
 */
export default function PsysonicLogo({ className, style }: Props) {
  return (
    <svg viewBox="99 323 317 56" xmlns="http://www.w3.org/2000/svg" style={style} className={className} aria-hidden="true" focusable="false">
      <g transform="translate(20.5)">
      <g
      transform="matrix(1.2771048,0,0,1.2771048,-63.727746,-168.96245)">
      <path
      d="m 112,386 h 16 c 8,0 14,3 14,11 0,8 -6,11 -14,11 h -10 v 16 h -6 z m 6,6 h 9 c 4,0 8,2 8,5 0,3 -4,5 -8,5 h -9 z"
      fill="#00E5FF" />
      <path
      d="m 152,407 c 0,-7 5,-10 11,-10 6,0 10,2 10,6 h -6 c 0,-2 -2,-2 -4,-2 -3,0 -5,1 -5,4 0,2 3,3 7,4 5,2 9,4 9,9 0,5 -5,7 -11,7 -7,0 -11,-3 -11,-7 h 6 c 0,3 2,3 5,3 3,0 5,-1 5,-3 0,-3 -2,-4 -6,-5 -5,-2 -10,-3 -10,-6 z"
      fill="var(--logo-text, var(--text-primary, #fff))" />
      <path
      d="m 180,398 h 6 l 6,15 6,-15 h 6 l -10,23 c -2,4 -6,7 -11,7 h -4 v -4 h 3 c 3,0 5,-2 7,-5 z"
      fill="var(--logo-text, var(--text-primary, #fff))" />
      <path
      d="m 210,407 c 0,-7 5,-10 11,-10 6,0 10,2 10,6 h -6 c 0,-2 -2,-2 -4,-2 -3,0 -5,1 -5,4 0,2 3,3 7,4 5,2 9,4 9,9 0,5 -5,7 -11,7 -7,0 -11,-3 -11,-7 h 6 c 0,3 2,3 5,3 3,0 5,-1 5,-3 0,-3 -2,-4 -6,-5 -5,-2 -10,-3 -10,-6 z"
      fill="var(--logo-text, var(--text-primary, #fff))" />
      <path
      d="m 246,397 c 9,0 15,6 15,14 0,8 -6,14 -15,14 -9,0 -15,-6 -15,-14 0,-8 6,-14 15,-14 z m 0,4 c -5,0 -9,4 -9,10 0,6 4,10 9,10 5,0 9,-16 9,-10 0,-6 -4,-10 -9,-10 z"
      fill="var(--logo-text, var(--text-primary, #fff))" />
      <path
      d="m 267,398 h 6 v 4 c 3,-4 8,-5 13,-5 7,0 11,4 11,11 v 16 h -6 v -15 c 0,-5 -3,-8 -8,-8 -5,0 -10,3 -10,9 v 14 h -6 z"
      fill="var(--logo-text, var(--text-primary, #fff))" />
      <circle
      cx="305"
      cy="391"
      r="3"
      fill="var(--logo-text, var(--text-primary, #fff))" />
      <rect
      x="302"
      y="398"
      width="6"
      height="26"
      rx="1"
      fill="var(--logo-text, var(--text-primary, #fff))" />
      <path
      d="m 314,386 h 8 l 14,18 14,-18 h 8 l -17,20 18,18 h -8 l -15,-16 -15,16 h -8 l 18,-18 z"
      fill="#FF007A" />
      </g>
      </g>
    </svg>
  );
}
