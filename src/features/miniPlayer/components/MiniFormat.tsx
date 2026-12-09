interface Props {
  /** "FLAC · 1411 kbps · 24/96 kHz"; the line stays (empty) when unknown. */
  format: string | null | undefined;
}

/**
 * One-line file type / bit rate / sample rate readout under the cover art.
 * The line is always rendered, even empty, so the player's height does not
 * change from one track to the next.
 */
export function MiniFormat({ format }: Props) {
  return (
    <div className="mini-player__format" title={format ?? undefined}>
      {format || ' '}
    </div>
  );
}
