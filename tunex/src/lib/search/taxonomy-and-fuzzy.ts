import { supabaseAdmin } from "@/lib/supabase/admin";
import { TUNEX_MOODS, songMatchesMood } from "@/lib/moods/catalog";
import {
  cleanForCompare,
  fuzzySimilarity,
  type ArtistRow,
  type SongRow,
  type TaxonomyMatch,
} from "@/lib/search/utils";

/**
 * Matches query against real catalog genres, languages, and the 12 TuneX mood taxonomy.
 */
export async function findTaxonomyMatches(query: string): Promise<{
  genres: TaxonomyMatch[];
  languages: TaxonomyMatch[];
  moods: TaxonomyMatch[];
}> {
  const cleanQ = cleanForCompare(query);
  if (!cleanQ || cleanQ.length < 2) {
    return { genres: [], languages: [], moods: [] };
  }

  const { data: rows } = await supabaseAdmin
    .from("songs")
    .select("genre, language, mood")
    .eq("published", true)
    .is("deleted_at", null)
    .limit(500);

  const genreCounts = new Map<string, number>();
  const langCounts = new Map<string, number>();
  const moodCounts = new Map<string, number>();

  for (const row of (rows ?? []) as Array<{
    genre?: string | null;
    language?: string | null;
    mood?: string | null;
  }>) {
    if (row.genre) {
      const g = row.genre.trim();
      if (g) genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
    }
    if (row.language) {
      const l = row.language.trim();
      if (l) langCounts.set(l, (langCounts.get(l) ?? 0) + 1);
    }
    for (const def of TUNEX_MOODS) {
      if (songMatchesMood(row, def) > 0) {
        moodCounts.set(def.id, (moodCounts.get(def.id) ?? 0) + 1);
      }
    }
  }

  const genres: TaxonomyMatch[] = Array.from(genreCounts.entries())
    .map(([label, count]) => ({
      label,
      count,
      sim: fuzzySimilarity(query, label),
    }))
    .filter((entry) => entry.sim >= 0.6 || cleanForCompare(entry.label).includes(cleanQ))
    .sort((a, b) => b.sim - a.sim || b.count - a.count)
    .slice(0, 6)
    .map(({ label, count }) => ({
      kind: "genre",
      label,
      count,
      href: `/search?q=${encodeURIComponent(label)}&genre=${encodeURIComponent(label)}`,
    }));

  const languages: TaxonomyMatch[] = Array.from(langCounts.entries())
    .map(([label, count]) => ({
      label,
      count,
      sim: fuzzySimilarity(query, label),
    }))
    .filter((entry) => entry.sim >= 0.6 || cleanForCompare(entry.label).includes(cleanQ))
    .sort((a, b) => b.sim - a.sim || b.count - a.count)
    .slice(0, 6)
    .map(({ label, count }) => ({
      kind: "language",
      label,
      count,
      href: `/search?q=${encodeURIComponent(label)}&lang=${encodeURIComponent(label)}`,
    }));

  const moods: TaxonomyMatch[] = TUNEX_MOODS.map((m) => ({
    label: m.name,
    slug: m.id,
    count: moodCounts.get(m.id) ?? 0,
    sim: Math.max(
      fuzzySimilarity(query, m.name),
      ...m.keywords.map((k) => fuzzySimilarity(query, k))
    ),
  }))
    .filter((entry) => entry.sim >= 0.65 || cleanForCompare(entry.label).includes(cleanQ))
    .sort((a, b) => b.sim - a.sim || b.count - a.count)
    .slice(0, 6)
    .map((m) => ({
      kind: "mood",
      label: m.label,
      count: m.count,
      href: `/moods?mood=${encodeURIComponent(m.slug)}`,
    }));

  return { genres, languages, moods };
}

/**
 * Typo-tolerant fallback search over published songs when ILIKE yields few matches.
 */
export async function fuzzyFallbackSongs(
  query: string,
  existingIds: Set<string>,
  limit: number,
  filters?: { language?: string; genre?: string }
): Promise<SongRow[]> {
  if (query.trim().length < 3) return [];

  let q = supabaseAdmin
    .from("songs")
    .select(
      "id,title,artist,artist_id,album,album_id,movie_name,movie_id,composer,lyricist,featured_artists,genre,mood,language,cover_url,audio_url,duration,plays,likes,is_featured,is_trending,has_video,has_lyrics,lyrics,lyrics_type,video_url,video_thumbnail"
    )
    .eq("published", true)
    .is("deleted_at", null);

  if (filters?.language && filters.language.toLowerCase() !== "all") {
    q = q.ilike("language", `%${filters.language}%`);
  }
  if (filters?.genre && filters.genre.toLowerCase() !== "all") {
    q = q.ilike("genre", `%${filters.genre}%`);
  }

  const { data } = await q.order("plays", { ascending: false }).limit(200);
  if (!data) return [];

  return (data as SongRow[])
    .filter((row) => !existingIds.has(row.id))
    .map((row) => {
      const sim = Math.max(
        fuzzySimilarity(query, row.title ?? ""),
        fuzzySimilarity(query, row.artist ?? ""),
        fuzzySimilarity(query, row.album ?? ""),
        fuzzySimilarity(query, row.genre ?? ""),
        fuzzySimilarity(query, row.mood ?? ""),
        fuzzySimilarity(query, row.language ?? "")
      );
      return { row, sim };
    })
    .filter((item) => item.sim >= 0.58)
    .sort((a, b) => b.sim - a.sim || Number(b.row.plays ?? 0) - Number(a.row.plays ?? 0))
    .slice(0, limit)
    .map((item) => item.row);
}

/**
 * Typo-tolerant fallback search over active artists.
 */
export async function fuzzyFallbackArtists(
  query: string,
  existingIds: Set<string>,
  limit: number
): Promise<ArtistRow[]> {
  if (query.trim().length < 3) return [];

  const { data } = await supabaseAdmin
    .from("artists")
    .select("id,name,slug,display_name,photo_url,bio,country,genres,is_verified,is_featured,is_trending,followers,plays")
    .eq("is_active", true)
    .is("deleted_at", null)
    .order("followers", { ascending: false })
    .limit(200);

  if (!data) return [];

  return (data as ArtistRow[])
    .filter((row) => !existingIds.has(row.id))
    .map((row) => {
      const sim = Math.max(
        fuzzySimilarity(query, row.name ?? ""),
        fuzzySimilarity(query, row.display_name ?? "")
      );
      return { row, sim };
    })
    .filter((item) => item.sim >= 0.6)
    .sort((a, b) => b.sim - a.sim || Number(b.row.followers ?? 0) - Number(a.row.followers ?? 0))
    .slice(0, limit)
    .map((item) => item.row);
}
