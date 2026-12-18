/**
 * Shared (client + server safe) definitions for the Playlist Creation Studio.
 *
 * IMPORTANT: this file must not import anything server-only. The server action
 * in `src/app/admin/actions/playlists.ts` re-validates every value here, so the
 * client rules are only a UX convenience.
 *
 * Schema notes (inspected from supabase/migrations):
 *  - `playlists.visibility` is constrained to ('public','private') -> no "unlisted".
 *  - There are no dedicated columns for type / language / genre / mood, so they are
 *    stored in the existing `metadata` jsonb column (and mirrored into `tags`).
 *  - Ordering lives in `playlist_songs.position` (integer, unique per playlist+song).
 *  - Theme lives in the existing `playlists.custom_theme` jsonb (MixColorThemeEditor).
 */

export const PLAYLIST_NAME_MIN = 2;
export const PLAYLIST_NAME_MAX = 80;
export const PLAYLIST_DESC_MAX = 500;
export const PLAYLIST_MAX_SONGS = 500;
export const MAX_SONG_OPTIONS = [25, 50, 100, 250, 500] as const;

export const COVER_MAX_BYTES = 10 * 1024 * 1024;
export const COVER_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export const PLAYLIST_TYPES = [
  { value: "official", label: "Official" },
  { value: "editorial", label: "Editorial" },
  { value: "artist", label: "Artist" },
  { value: "movie", label: "Movie" },
  { value: "mood", label: "Mood" },
  { value: "genre", label: "Genre" },
  { value: "festival", label: "Festival" },
  { value: "trending", label: "Trending" },
  { value: "custom", label: "Custom" },
] as const;

export type PlaylistTypeValue = (typeof PLAYLIST_TYPES)[number]["value"];

export const PLAYLIST_MOODS = [
  "Chill",
  "Romantic",
  "Energetic",
  "Sad",
  "Devotional",
  "Party",
  "Focus",
  "Nostalgic",
  "Workout",
  "Other",
] as const;

/** Fallback options merged with whatever distinct values exist on real songs. */
export const DEFAULT_LANGUAGES = [
  "Hindi",
  "English",
  "Punjabi",
  "Tamil",
  "Telugu",
  "Malayalam",
  "Kannada",
  "Bengali",
  "Marathi",
  "Gujarati",
  "Urdu",
  "Instrumental",
  "Other",
] as const;

export const DEFAULT_GENRES = [
  "Bollywood",
  "Pop",
  "Hip-Hop",
  "Rock",
  "Electronic",
  "Classical",
  "Devotional",
  "Romantic",
  "Folk",
  "Indie",
  "Jazz",
  "Ghazal",
  "Sufi",
  "Soundtrack",
  "Other",
] as const;

/**
 * Merges predefined studio options with distinct values from existing songs,
 * deduplicating case-insensitively, sorting alphabetically, and keeping "Other" last.
 */
export function mergeStudioOptions(defaults: readonly string[], extra: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...extra, ...defaults]) {
    const v = raw.trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (key === "other") continue;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(v);
    }
  }
  out.sort((a, b) => a.localeCompare(b));
  out.push("Other");
  return out;
}

/**
 * Splits a stored metadata value into select value + manual "Other" input value.
 */
export function splitCustomOption(
  rawValue: string | null | undefined,
  predefined: readonly string[]
): { value: string; custom: string } {
  const trimmed = typeof rawValue === "string" ? rawValue.trim() : "";
  if (!trimmed) return { value: "", custom: "" };
  const known = predefined.filter((opt) => opt !== "Other");
  if (known.includes(trimmed)) {
    return { value: trimmed, custom: "" };
  }
  return { value: "Other", custom: trimmed };
}

/** Resolves the final metadata value from the select + manual "Other" input. */
export function resolveCustomOption(value: string, customValue: string): string {
  return value === "Other" ? customValue.trim() : value;
}

export type StudioVisibility = "public" | "private";

/** Serializable payload sent to the server action (cover file travels separately in FormData). */
export interface StudioPayload {
  title: string;
  description: string;
  playlistType: PlaylistTypeValue;
  language: string;
  genre: string;
  mood: string;
  visibility: StudioVisibility;
  isOfficial: boolean;
  isFeatured: boolean;
  /** true => published (Create Playlist), false => saved as an unpublished draft */
  publish: boolean;
  coverUrl: string | null;
  theme: Record<string, unknown> | null;
  songIds: string[];
  maxSongs: number | null;
}

export type StudioFieldErrors = Partial<
  Record<"title" | "description" | "cover" | "theme" | "songs" | "visibility" | "metadata", string>
>;

export interface StudioCreatedPlaylist {
  id: string;
  title: string;
  slug?: string;
  description?: string | null;
  cover_url?: string | null;
  visibility?: string | null;
  is_official?: boolean;
  is_featured?: boolean;
  published?: boolean;
  is_active?: boolean;
  created_at?: string;
  custom_theme?: Record<string, unknown> | null;
  song_count: number;
}

export type StudioResult =
  | { success: true; data: StudioCreatedPlaylist }
  | { success: false; error: string; fieldErrors?: StudioFieldErrors };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Trim + collapse inner whitespace. */
export function normalizePlaylistName(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function validatePlaylistName(raw: string): string | null {
  const name = normalizePlaylistName(raw);
  if (!name) return "Playlist name is required.";
  if (name.length < PLAYLIST_NAME_MIN) return `Use at least ${PLAYLIST_NAME_MIN} characters.`;
  if (name.length > PLAYLIST_NAME_MAX) return `Keep the name under ${PLAYLIST_NAME_MAX} characters.`;
  if (!/[\p{L}\p{N}]/u.test(name)) return "Name must contain at least one letter or number.";
  if (/(.)\1{5,}/u.test(name)) return "That name looks invalid. Avoid long repeated characters.";
  return null;
}

export function validatePlaylistDescription(raw: string): string | null {
  if (raw.trim().length > PLAYLIST_DESC_MAX) {
    return `Keep the description under ${PLAYLIST_DESC_MAX} characters.`;
  }
  return null;
}

export function validateCoverUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return "Artwork URL must start with http:// or https://.";
    }
    return null;
  } catch {
    return "Enter a valid artwork URL.";
  }
}

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_RE = /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)$/i;

/** Returns the first invalid color-looking string found in a theme object, or null. */
export function findInvalidThemeColor(value: unknown, depth = 0): string | null {
  if (depth > 6 || value == null) return null;
  if (typeof value === "string") {
    const v = value.trim();
    if (v.startsWith("#")) return HEX_RE.test(v) ? null : v;
    if (/^rgba?\(/i.test(v)) return RGB_RE.test(v) ? null : v;
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const bad = findInvalidThemeColor(item, depth + 1);
      if (bad) return bad;
    }
    return null;
  }
  if (typeof value === "object") {
    for (const item of Object.values(value as Record<string, unknown>)) {
      const bad = findInvalidThemeColor(item, depth + 1);
      if (bad) return bad;
    }
  }
  return null;
}

export interface PlaylistTemplate {
  id: string;
  label: string;
  description: string;
  name: string;
  playlistType: PlaylistTypeValue;
  mood: string;
  genre: string;
  language: string;
}

/** Client-side presets only. They prefill metadata and never create anything. */
export const PLAYLIST_TEMPLATES: PlaylistTemplate[] = [
  {
    id: "trending-now",
    label: "Trending Now",
    name: "Trending Now",
    description: "The tracks everyone on TuneX is listening to right now.",
    playlistType: "trending",
    mood: "Energetic",
    genre: "",
    language: "",
  },
  {
    id: "new-releases",
    label: "New Releases",
    name: "New Releases",
    description: "Fresh drops and the latest arrivals, updated by the TuneX editors.",
    playlistType: "official",
    mood: "",
    genre: "",
    language: "",
  },
  {
    id: "chill",
    label: "Chill",
    name: "Chill Vibes",
    description: "Slow down and unwind with a laid-back selection.",
    playlistType: "mood",
    mood: "Chill",
    genre: "",
    language: "",
  },
  {
    id: "romantic",
    label: "Romantic",
    name: "Romantic Hits",
    description: "Love songs for every kind of evening.",
    playlistType: "mood",
    mood: "Romantic",
    genre: "Romantic",
    language: "",
  },
  {
    id: "workout",
    label: "Workout",
    name: "Workout Fuel",
    description: "High-tempo tracks to keep you moving.",
    playlistType: "mood",
    mood: "Workout",
    genre: "",
    language: "",
  },
  {
    id: "party",
    label: "Party",
    name: "Party Starters",
    description: "Turn the volume up. Dance-floor ready tracks.",
    playlistType: "mood",
    mood: "Party",
    genre: "",
    language: "",
  },
  {
    id: "devotional",
    label: "Devotional",
    name: "Devotional Essentials",
    description: "Peaceful bhajans, aartis and spiritual listening.",
    playlistType: "genre",
    mood: "Devotional",
    genre: "Devotional",
    language: "Hindi",
  },
  {
    id: "bollywood-classics",
    label: "Bollywood Classics",
    name: "Bollywood Classics",
    description: "Timeless Bollywood songs that never go out of style.",
    playlistType: "genre",
    mood: "Nostalgic",
    genre: "Bollywood",
    language: "Hindi",
  },
];
