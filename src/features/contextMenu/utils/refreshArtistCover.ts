import { coverServerScopeForServerId } from '@/cover/serverScope';
import { ensureCoverTierDiskSrc, invalidateCoverEntity, resolveArtistCoverRefFromLibrary } from '@/cover';
import type { SubsonicArtist } from '@/lib/api/subsonicTypes';

/**
 * Drop every cached copy of an artist's picture and download the server's
 * current one. Psysonic keeps the first picture it fetched and cannot see that
 * the server replaced it, so this is the manual way to pick up a new one.
 * Server art only: external (fanart.tv) backdrops are left alone.
 */
export async function refreshArtistCover(
  artist: Pick<SubsonicArtist, 'id' | 'coverArt' | 'serverId'>,
): Promise<void> {
  const ref = await resolveArtistCoverRefFromLibrary(
    artist.id,
    artist.coverArt,
    coverServerScopeForServerId(artist.serverId),
  );
  await invalidateCoverEntity(ref);
  // Warm a display tier so the next view paints the new picture at once.
  await ensureCoverTierDiskSrc(ref, 800).catch(() => '');
}
