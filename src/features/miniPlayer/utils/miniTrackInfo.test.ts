import { describe, expect, it } from 'vitest';
import { miniFormatText, toMini } from '@/features/miniPlayer/utils/miniTrackInfo';
import type { ResolvedStreamFormat } from '@/lib/media/streamFormat';

describe('toMini', () => {
  it('hands the explicit status to the mini player window', () => {
    const mini = toMini({
      id: 't1', title: 'Song', artist: 'Artist', album: 'Album', albumId: 'a1',
      duration: 100, explicitStatus: 'explicit',
    });
    expect(mini.explicitStatus).toBe('explicit');
  });
});

describe('miniFormatText', () => {
  const track = { id: 't1', suffix: 'flac', bitRate: 1411, samplingRate: 96000, bitDepth: 24 };

  it('shows type, bit rate and depth/rate from the server metadata', () => {
    expect(miniFormatText(track, null)).toBe('FLAC · 1411 kbps · 24/96 kHz');
  });

  it('prefers the decoded rate when the live format is for this track', () => {
    const resolved = {
      trackId: 't1', codec: 'flac', sampleRate: 44100, bitsPerSample: 16, lossless: true,
    } as ResolvedStreamFormat;
    expect(miniFormatText(track, resolved)).toBe('FLAC · 1411 kbps · 16/44.1 kHz');
  });

  it('ignores a live format that belongs to another track', () => {
    const resolved = {
      trackId: 'other', codec: 'mp3', sampleRate: 44100, lossless: false,
    } as ResolvedStreamFormat;
    expect(miniFormatText(track, resolved)).toBe('FLAC · 1411 kbps · 24/96 kHz');
  });

  it('is null when nothing is known', () => {
    expect(miniFormatText({ id: 'x' }, null)).toBeNull();
    expect(miniFormatText(null, null)).toBeNull();
  });
});
