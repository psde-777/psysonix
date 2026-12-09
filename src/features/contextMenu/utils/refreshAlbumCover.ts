import { albumCoverRef } from '@/cover/ref';
import { coverServerScopeForServerId } from '@/cover/serverScope';
import { ensureCoverTierDiskSrc, invalidateCoverEntity } from '@/cover';
import type { SubsonicAlbum } from '@/lib/api/subsonicTypes';

/**
 * Drop every cached copy of an album's cover and download the server's current
 * art. Psysonic keeps the first cover it fetched and cannot see that the server
 * replaced it, so this is the manual way to pick up new art.
 */
export async function refreshAlbumCover(
  album: Pick<SubsonicAlbum, 'id' | 'coverArt' | 'serverId'>,
): Promise<void> {
  const ref = albumCoverRef(album.id, album.coverArt, coverServerScopeForServerId(album.serverId));
  await invalidateCoverEntity(ref);
  // Warm a display tier so the next view paints the new image at once.
  await ensureCoverTierDiskSrc(ref, 800).catch(() => '');
}
