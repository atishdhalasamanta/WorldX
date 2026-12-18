import type { Song } from "@/app/admin/actions/songs";
import { buildCloudinaryDeliveryUrl } from "@/lib/cloudinary-utils";

export function sanitizeUrl(val: unknown): string | null {
  if (!val || typeof val !== "string") return null;
  const trimmed = val.trim();
  if (
    trimmed === "" ||
    trimmed.toLowerCase() === "null" ||
    trimmed.toLowerCase() === "undefined" ||
    trimmed.toLowerCase() === "none" ||
    trimmed.toLowerCase() === "n/a"
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Returns an ordered, deduplicated list of all valid cover artwork URL candidates
 * for a song, in priority order.
 */
export function getAllSongCoverCandidates(
  song: Partial<Song> | null | undefined,
): string[] {
  if (!song) return [];

  const candidates: string[] = [];
  const add = (val: unknown) => {
    const sanitized = sanitizeUrl(val);
    if (sanitized && !candidates.includes(sanitized)) {
      candidates.push(sanitized);
    }
  };

  const songRecord = song as Record<string, unknown>;

  // 1. Primary explicit cover URLs
  add(song.cover_url);
  add(song.image_url);
  add(songRecord.cover_image_url);
  add(songRecord.artwork_url);

  // 2. Thumbnails & artwork fallbacks
  add(song.thumbnail_url);
  add(song.thumbnail);
  add(songRecord.video_thumbnail);
  add(songRecord.promotional_artwork_url);
  add(songRecord.cover);
  add(songRecord.image);
  add(songRecord.artwork);

  // 3. Cloudinary public ID generation
  if (song.cover_public_id) {
    const delivery = buildCloudinaryDeliveryUrl(song.cover_public_id, {
      resourceType: "image",
    });
    add(delivery);
  }

  // 4. Movie poster / backdrop fallbacks for soundtrack songs
  if (song.movie_id || song.movie_name) {
    const movieObj =
      songRecord.movies ||
      songRecord.movie;
    if (movieObj && typeof movieObj === "object") {
      const movieRecord = movieObj as Record<string, unknown>;
      add(movieRecord.poster_url);
      add(movieRecord.backdrop_url);
      add(movieRecord.banner_url);
    }
    add(songRecord.movie_poster_url);
  }

  return candidates;
}

/**
 * Resolves the best available cover URL for a song.
 */
export function resolveSongCoverUrl(
  song: Partial<Song> | null | undefined,
): string | null {
  const candidates = getAllSongCoverCandidates(song);
  return candidates.length > 0 ? candidates[0] : null;
}
