import React from 'react';

interface Props {
  className?: string;
  style?: React.CSSProperties;
}

/** Collapsed-sidebar mark: the PsysoniX "X" with its play button (branding/icon-small.svg). */
export default function PSmallLogo({ className, style }: Props) {
  return (
    <svg viewBox="136 92 240 240" xmlns="http://www.w3.org/2000/svg" style={style} className={className} aria-hidden="true" focusable="false">
      <path d="M 144 100 L 210 100 L 368 258 L 368 324 L 302 324 L 144 166 Z" fill="#00E5FF"/>
      <path d="M 368 100 L 302 100 L 144 258 L 144 324 L 210 324 L 368 166 Z" fill="#FF007A"/>
      <polygon points="256,150 318,212 256,274 194,212" fill="#8B2CFF"/>
      <polygon points="152,122 174,122 198,146 176,146" fill="#111529"/>
      <polygon points="172,142 194,142 214,162 192,162" fill="#111529"/>
      <polygon points="360,122 338,122 314,146 336,146" fill="#111529"/>
      <polygon points="340,142 318,142 298,162 320,162" fill="#111529"/>
      <polygon points="152,302 174,302 198,278 176,278" fill="#111529"/>
      <polygon points="172,282 194,282 214,262 192,262" fill="#111529"/>
      <polygon points="360,302 338,302 314,278 336,278" fill="#111529"/>
      <polygon points="340,282 318,282 298,262 320,262" fill="#111529"/>
      <circle cx="256" cy="212" r="54" fill="#FFFFFF"/>
      <circle cx="256" cy="212" r="44" fill="#111529"/>
      <polygon points="246,192 274,212 246,232" fill="#FFFFFF"/>
      <circle cx="256" cy="212" r="50" fill="none" stroke="#111529" strokeWidth="2" strokeDasharray="6 4"/>
    </svg>
  );
}
