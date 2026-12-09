/**
 * Why the volume slider can't be used right now, or `null` when it can.
 *
 * - `hub`: another device is the active player and sets its own volume.
 * - `bitPerfect`: Native Hi-Res Playback (bit-perfect) is on. The engine writes
 *   the file's samples to the DAC untouched, so there is no software volume.
 */
export type VolumeLockReason = 'hub' | 'bitPerfect';

export function volumeLockReason(hubFixed: boolean, bitPerfect: boolean): VolumeLockReason | null {
  if (hubFixed) return 'hub';
  if (bitPerfect) return 'bitPerfect';
  return null;
}

/** i18n key for the visible explanation next to a locked volume control. */
export function volumeLockHintKey(reason: VolumeLockReason | null): string {
  return reason === 'bitPerfect' ? 'player.bitPerfectVolumeFixed' : 'player.hubVolumeOnDevice';
}
