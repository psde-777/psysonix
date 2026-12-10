import { describe, expect, it, vi } from 'vitest';

const ref = vi.hoisted(() => ({ cacheKind: 'artist', cacheEntityId: 'ar1', fetchCoverArtId: 'ar-ar1' }));
const invalidate = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const ensure = vi.hoisted(() => vi.fn().mockResolvedValue(''));
const resolve = vi.hoisted(() => vi.fn().mockResolvedValue(ref));
vi.mock('@/cover', () => ({
  invalidateCoverEntity: invalidate,
  ensureCoverTierDiskSrc: ensure,
  resolveArtistCoverRefFromLibrary: resolve,
}));

import { refreshArtistCover } from './refreshArtistCover';

describe('refreshArtistCover', () => {
  it('drops the cached picture, then downloads a fresh display tier', async () => {
    await refreshArtistCover({ id: 'ar1', coverArt: undefined, serverId: undefined });
    expect(resolve).toHaveBeenCalledWith('ar1', undefined, expect.anything());
    expect(invalidate).toHaveBeenCalledWith(ref);
    expect(ensure).toHaveBeenCalledWith(ref, 800);
    expect(invalidate.mock.invocationCallOrder[0]).toBeLessThan(ensure.mock.invocationCallOrder[0]);
  });
});
