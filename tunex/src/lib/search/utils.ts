/**
 * Shared helpers used by both the /api/search route and the server action
 * `searchContent`. Keeping these in one place guarantees identical
 * normalization, ranking, and result-shaping behavior.
 */

export interface TaxonomyMatch {
  kind: "genre" | "language" | "mood";
  label: string;
  count: number;
  href: string;
}

export interface SearchResults {
  songs: SongRow[];
  artists: ArtistRow[];
  albums: AlbumRow[];
  movies: MovieRow[];
  playlists: PlaylistRow[];
  videos: VideoRow[];
  genres?: TaxonomyMatch[];
  languages?: TaxonomyMatch[];
  moods?: TaxonomyMatch[];
}

export interface SongRow {
  id: string;
  title: string;
  artist: string;
  artist_id?: string | null;
  album?: string | null;
  album_id?: string | null;
  movie_name?: string | null;
  movie_id?: string | null;
  composer?: string | null;
  lyricist?: string | null;
  featured_artists?: string | null;
  genre?: string | null;
  mood?: string | null;
  language?: string | null;
  cover_url?: string | null;
  audio_url?: string | null;
  duration?: number | null;
  plays?: number | null;
  likes?: number | null;
  is_featured?: boolean | null;
  is_trending?: boolean | null;
  has_video?: boolean | null;
  has_lyrics?: boolean | null;
  lyrics?: string | null;
  lyrics_type?: string | null;
  video_url?: string | null;
  video_thumbnail?: string | null;
}

export interface ArtistRow {
  id: string;
  name: string;
  slug?: string | null;
  display_name?: string | null;
  photo_url?: string | null;
  bio?: string | null;
  country?: string | null;
  genres?: string[] | null;
  is_verified?: boolean | null;
  is_featured?: boolean | null;
  is_trending?: boolean | null;
  followers?: number | null;
  plays?: number | null;
}

export interface AlbumRow {
  id: string;
  name: string;
  slug?: string | null;
  artist_id?: string | null;
  artist_name?: string | null;
  cover_url?: string | null;
  release_date?: string | null;
  is_featured?: boolean | null;
  plays?: number | null;
}

export interface MovieRow {
  id: string;
  name: string;
  slug?: string | null;
  poster_url?: string | null;
  banner_url?: string | null;
  release_year?: number | null;
  language?: string | null;
  genre?: string | null;
  director?: string | null;
  cast?: string | null;
  song_count?: number;
  has_soundtrack?: boolean;
}

export interface PlaylistRow {
  id: string;
  title: string;
  slug?: string | null;
  description?: string | null;
  cover_url?: string | null;
  visibility?: string | null;
  is_featured?: boolean | null;
  is_trending?: boolean | null;
  followers?: number | null;
  user_id?: string | null;
}

export interface VideoRow {
  id: string;
  title: string;
  artist: string;
  artist_id?: string | null;
  album?: string | null;
  thumbnail_url?: string | null;
  video_url?: string | null;
  duration?: number | null;
  plays?: number | null;
  views?: number | null;
  is_official?: boolean | null;
}

// ---------------------------------------------------------------------------
// Normalization
// ---------------------------------------------------------------------------

/** Trim whitespace and collapse runs of spaces. */
export function normalizeQuery(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

/** Escape PostgreSQL ILIKE wildcards so user input matches literally. */
export function escapeIlike(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/** Strip control characters and cap length. */
export function sanitizeQuery(raw: string, max = 100): string {
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max);
}

/** Strip accents/diacritics and normalize punctuation to single space. */
export function stripAccentsAndPunctuation(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,:;\-_'"`~!?()[\]{}|/\\@#$%^&*+=<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Clean for forgiving comparison. */
export function cleanForCompare(str: string): string {
  return stripAccentsAndPunctuation(str).toLowerCase();
}

/**
 * Build a robust set of fallback LIKE patterns for PostgreSQL ILIKE queries.
 * Handles literal match, space removal, punctuation stripping, word wildcards,
 * and diacritic normalization (e.g. Brahmāstra vs Brahmastra, A. R. Rahman vs ar rahman).
 */
export function buildPatterns(query: string): string[] {
  const trimmed = normalizeQuery(query);
  if (!trimmed) return [];

  const patterns = new Set<string>();

  // 1. Literal pattern
  patterns.add(`%${escapeIlike(trimmed)}%`);

  // 2. Compact pattern (no whitespace)
  const compact = trimmed.replace(/\s+/g, "");
  if (compact && compact !== trimmed) {
    patterns.add(`%${escapeIlike(compact)}%`);
  }

  // 3. Punctuation/accent stripped pattern
  const cleaned = stripAccentsAndPunctuation(trimmed);
  if (cleaned && cleaned !== trimmed) {
    patterns.add(`%${escapeIlike(cleaned)}%`);
  }

  // 4. Tokenized word wildcards: e.g. "dhurandhar revenge" -> "%dhurandhar%revenge%"
  const words = (cleaned || trimmed).split(" ").filter((w) => w.length > 0);
  if (words.length > 0) {
    patterns.add(`%${words.map(escapeIlike).join("%")}%`);
    // Expand initials tokens (e.g. "ar" -> "a%r") so "ar rahman" matches "A. R. Rahman"
    const expanded = words
      .map((w) => (w.length <= 2 ? w.split("").map(escapeIlike).join("%") : escapeIlike(w)))
      .join("%");
    if (expanded) {
      patterns.add(`%${expanded}%`);
    }
  }

  return Array.from(patterns);
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

function scoreSong(row: SongRow, q: string): number {
  const Q = q.toLowerCase();
  const cQ = cleanForCompare(q);
  const cQNoSpace = cQ.replace(/\s+/g, "");

  const title = (row.title ?? "").toLowerCase();
  const cTitle = cleanForCompare(row.title ?? "");
  const cTitleNoSpace = cTitle.replace(/\s+/g, "");

  const artist = (row.artist ?? "").toLowerCase();
  const cArtist = cleanForCompare(row.artist ?? "");
  const cArtistNoSpace = cArtist.replace(/\s+/g, "");

  const album = (row.album ?? "").toLowerCase();
  const cAlbum = cleanForCompare(row.album ?? "");
  const cAlbumNoSpace = cAlbum.replace(/\s+/g, "");

  const movieName = (row.movie_name ?? "").toLowerCase();
  const cMovie = cleanForCompare(row.movie_name ?? "");

  const composer = (row.composer ?? "").toLowerCase();
  const featured = (row.featured_artists ?? "").toLowerCase();
  const genre = (row.genre ?? "").toLowerCase();
  const mood = (row.mood ?? "").toLowerCase();

  let s = 0;
  if (title === Q || (cTitle && cTitle === cQ) || (cTitleNoSpace && cTitleNoSpace === cQNoSpace)) s += 1000;
  else if (title.startsWith(Q) || (cTitle && cTitle.startsWith(cQ)) || (cTitleNoSpace && cTitleNoSpace.startsWith(cQNoSpace))) s += 500;
  else if (title.includes(Q) || (cTitle && cTitle.includes(cQ)) || (cTitleNoSpace && cTitleNoSpace.includes(cQNoSpace))) s += 200;

  if (artist === Q || (cArtist && cArtist === cQ) || (cArtistNoSpace && cArtistNoSpace === cQNoSpace)) s += 400;
  else if (artist.startsWith(Q) || (cArtist && cArtist.startsWith(cQ)) || (cArtistNoSpace && cArtistNoSpace.startsWith(cQNoSpace))) s += 200;
  else if (artist.includes(Q) || (cArtist && cArtist.includes(cQ)) || (cArtistNoSpace && cArtistNoSpace.includes(cQNoSpace))) s += 80;

  if (movieName.includes(Q) || (cMovie && cMovie.includes(cQ))) s += 80;
  if (album.includes(Q) || (cAlbum && cAlbum.includes(cQ)) || (cAlbumNoSpace && cAlbumNoSpace.includes(cQNoSpace))) s += 60;
  if (composer.includes(Q)) s += 40;
  if (featured.includes(Q)) s += 50;
  if (genre.includes(Q) || mood.includes(Q)) s += 30;
  if (row.is_featured) s += 10;
  if (row.is_trending) s += 5;
  return s;
}

function scoreArtist(row: ArtistRow, q: string): number {
  const Q = q.toLowerCase();
  const cQ = cleanForCompare(q);
  const cQNoSpace = cQ.replace(/\s+/g, "");

  const name = (row.name ?? "").toLowerCase();
  const cName = cleanForCompare(row.name ?? "");
  const cNameNoSpace = cName.replace(/\s+/g, "");

  const display = (row.display_name ?? "").toLowerCase();
  const cDisplay = cleanForCompare(row.display_name ?? "");
  const cDisplayNoSpace = cDisplay.replace(/\s+/g, "");

  const bio = (row.bio ?? "").toLowerCase();
  const country = (row.country ?? "").toLowerCase();

  let s = 0;
  if (name === Q || (cName && cName === cQ) || (cNameNoSpace && cNameNoSpace === cQNoSpace)) s += 1000;
  else if (name.startsWith(Q) || (cName && cName.startsWith(cQ)) || (cNameNoSpace && cNameNoSpace.startsWith(cQNoSpace))) s += 500;
  else if (name.includes(Q) || (cName && cName.includes(cQ)) || (cNameNoSpace && cNameNoSpace.includes(cQNoSpace))) s += 200;

  if (display && (display.includes(Q) || (cDisplay && cDisplay.includes(cQ)) || (cDisplayNoSpace && cDisplayNoSpace.includes(cQNoSpace)))) s += 80;
  if (bio.includes(Q)) s += 30;
  if (country.includes(Q)) s += 20;
  if (row.is_featured) s += 10;
  if (row.is_verified) s += 5;
  return s;
}

function scoreAlbum(row: AlbumRow, q: string): number {
  const Q = q.toLowerCase();
  const cQ = cleanForCompare(q);
  const cQNoSpace = cQ.replace(/\s+/g, "");

  const name = (row.name ?? "").toLowerCase();
  const cName = cleanForCompare(row.name ?? "");
  const cNameNoSpace = cName.replace(/\s+/g, "");

  const artist = (row.artist_name ?? "").toLowerCase();

  let s = 0;
  if (name === Q || (cName && cName === cQ) || (cNameNoSpace && cNameNoSpace === cQNoSpace)) s += 1000;
  else if (name.startsWith(Q) || (cName && cName.startsWith(cQ)) || (cNameNoSpace && cNameNoSpace.startsWith(cQNoSpace))) s += 500;
  else if (name.includes(Q) || (cName && cName.includes(cQ)) || (cNameNoSpace && cNameNoSpace.includes(cQNoSpace))) s += 200;

  if (artist.includes(Q)) s += 80;
  if (row.is_featured) s += 10;
  return s;
}

function scorePlaylist(row: PlaylistRow, q: string): number {
  const Q = q.toLowerCase();
  const cQ = cleanForCompare(q);
  const cQNoSpace = cQ.replace(/\s+/g, "");

  const title = (row.title ?? "").toLowerCase();
  const cTitle = cleanForCompare(row.title ?? "");
  const cTitleNoSpace = cTitle.replace(/\s+/g, "");

  const desc = (row.description ?? "").toLowerCase();

  let s = 0;
  if (title === Q || (cTitle && cTitle === cQ) || (cTitleNoSpace && cTitleNoSpace === cQNoSpace)) s += 1000;
  else if (title.startsWith(Q) || (cTitle && cTitle.startsWith(cQ)) || (cTitleNoSpace && cTitleNoSpace.startsWith(cQNoSpace))) s += 500;
  else if (title.includes(Q) || (cTitle && cTitle.includes(cQ)) || (cTitleNoSpace && cTitleNoSpace.includes(cQNoSpace))) s += 200;

  if (desc.includes(Q)) s += 30;
  if (row.is_featured) s += 10;
  return s;
}

function scoreMovie(row: MovieRow, q: string): number {
  const Q = q.toLowerCase();
  const cQ = cleanForCompare(q);
  const cQNoSpace = cQ.replace(/\s+/g, "");

  // If the query explicitly seeks soundtrack content and this movie has no verified soundtrack songs, score 0
  if (Q.includes("soundtrack") && !row.has_soundtrack) {
    return 0;
  }

  const name = (row.name ?? "").toLowerCase();
  const cName = cleanForCompare(row.name ?? "");
  const cNameNoSpace = cName.replace(/\s+/g, "");

  const director = (row.director ?? "").toLowerCase();
  const cast = (row.cast ?? "").toLowerCase();
  const genre = (row.genre ?? "").toLowerCase();

  let s = 0;
  if (name === Q || (cName && cName === cQ) || (cNameNoSpace && cNameNoSpace === cQNoSpace)) s += 1000;
  else if (name.startsWith(Q) || (cName && cName.startsWith(cQ)) || (cNameNoSpace && cNameNoSpace.startsWith(cQNoSpace))) s += 500;
  else if (name.includes(Q) || (cName && cName.includes(cQ)) || (cNameNoSpace && cNameNoSpace.includes(cQNoSpace))) s += 200;

  if (cast.includes(Q)) s += 60;
  if (director.includes(Q)) s += 30;
  if (genre.includes(Q)) s += 20;
  return s;
}

function scoreVideo(row: VideoRow, q: string): number {
  const Q = q.toLowerCase();
  const cQ = cleanForCompare(q);
  const cQNoSpace = cQ.replace(/\s+/g, "");

  const title = (row.title ?? "").toLowerCase();
  const cTitle = cleanForCompare(row.title ?? "");
  const cTitleNoSpace = cTitle.replace(/\s+/g, "");

  const artist = (row.artist ?? "").toLowerCase();

  let s = 0;
  if (title === Q || (cTitle && cTitle === cQ) || (cTitleNoSpace && cTitleNoSpace === cQNoSpace)) s += 1000;
  else if (title.startsWith(Q) || (cTitle && cTitle.startsWith(cQ)) || (cTitleNoSpace && cTitleNoSpace.startsWith(cQNoSpace))) s += 500;
  else if (title.includes(Q) || (cTitle && cTitle.includes(cQ)) || (cTitleNoSpace && cTitleNoSpace.includes(cQNoSpace))) s += 200;

  if (artist.includes(Q)) s += 80;
  return s;
}

/** Dedupe, score, and trim result arrays. Sort: score desc → plays desc. */
export function rankAndTrim<T extends { id: string; plays?: number | null }>(
  rows: T[],
  query: string,
  score: (row: T, q: string) => number,
  limit: number,
): T[] {
  if (!rows?.length) return [];
  const seen = new Set<string>();
  const deduped: T[] = [];
  for (const row of rows) {
    const id = String(row.id ?? "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    deduped.push(row);
  }
  return deduped
    .map((row) => ({ row, score: score(row, query) }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const ap = Number(a.row.plays ?? 0);
      const bp = Number(b.row.plays ?? 0);
      return bp - ap;
    })
    .slice(0, limit)
    .map(({ row }) => row);
}

export const SCORERS = {
  song: scoreSong,
  artist: scoreArtist,
  album: scoreAlbum,
  playlist: scorePlaylist,
  movie: scoreMovie,
  video: scoreVideo,
};

export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  let curr = new Array<number>(n + 1).fill(0);

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

export function fuzzySimilarity(query: string, candidate: string): number {
  const q = cleanForCompare(query);
  const c = cleanForCompare(candidate);
  if (!q || !c) return 0;
  if (c === q) return 1;
  if (c.includes(q)) return 0.92;

  const words = c.split(" ").filter(Boolean);
  let best = 0;
  for (const token of [c, ...words]) {
    const maxLen = Math.max(q.length, token.length);
    if (maxLen === 0) continue;
    const dist = levenshteinDistance(q, token);
    const sim = 1 - dist / maxLen;
    if (sim > best) best = sim;
  }
  return best;
}

export function emptyResults(): SearchResults {
  return {
    songs: [],
    artists: [],
    albums: [],
    movies: [],
    playlists: [],
    videos: [],
    genres: [],
    languages: [],
    moods: [],
  };
}
