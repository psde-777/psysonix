import { describe, expect, it, vi } from 'vitest';

const invalidate = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const ensure = vi.hoisted(() => vi.fn().mockResolvedValue(''));
vi.mock('@/cover', () => ({
  invalidateCoverEntity: invalidate,
  ensureCoverTierDiskSrc: ensure,
}));

import { refreshAlbumCover } from './refreshAlbumCover';

describe('refreshAlbumCover', () => {
  it('drops the cached cover, then downloads a fresh display tier', async () => {
    await refreshAlbumCover({ id: 'abc', coverArt: undefined, serverId: undefined });
    expect(invalidate).toHaveBeenCalledTimes(1);
    const ref = invalidate.mock.calls[0][0];
    expect(ref.cacheKind).toBe('album');
    expect(ref.cacheEntityId).toBe('abc');
    expect(ensure).toHaveBeenCalledWith(ref, 800);
    expect(invalidate.mock.invocationCallOrder[0]).toBeLessThan(ensure.mock.invocationCallOrder[0]);
  });
});
