import { describe, expect, it } from 'vitest';
import { volumeLockHintKey, volumeLockReason } from './volumeLock';

describe('volumeLockReason', () => {
  it('is unlocked when neither a hub device nor bit-perfect applies', () => {
    expect(volumeLockReason(false, false)).toBeNull();
  });

  it('locks for bit-perfect (Native Hi-Res Playback)', () => {
    expect(volumeLockReason(false, true)).toBe('bitPerfect');
  });

  it('locks for a hub device that sets its own volume', () => {
    expect(volumeLockReason(true, false)).toBe('hub');
  });

  it('prefers the hub reason when both apply, since the remote device owns the volume', () => {
    expect(volumeLockReason(true, true)).toBe('hub');
  });
});

describe('volumeLockHintKey', () => {
  it('maps each reason to its own explanation', () => {
    expect(volumeLockHintKey('bitPerfect')).toBe('player.bitPerfectVolumeFixed');
    expect(volumeLockHintKey('hub')).toBe('player.hubVolumeOnDevice');
    expect(volumeLockHintKey(null)).toBe('player.hubVolumeOnDevice');
  });
});
