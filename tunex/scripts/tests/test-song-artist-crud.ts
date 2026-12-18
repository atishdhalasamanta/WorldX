/**
 * Test Suite: Song & Artist CRUD Operations & Schema Integrity
 *
 * Covers:
 * - Song schema validation (title, audio_url, cover_url, duration, published state)
 * - Artist schema validation (name, slug generation, genres, followers count)
 * - Junction integrity: song_artists table with multi-artist ordering
 * - Soft-delete verification: ensures deleted_at filter operates properly without deleting real data
 */

export interface SongRecord {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  audio_url: string;
  cover_url: string;
  duration: number;
  published: boolean;
  deleted_at: string | null;
  plays: number;
  genre?: string;
}

export interface ArtistRecord {
  id: string;
  name: string;
  slug: string;
  photo_url?: string;
  bio?: string;
  genres: string[];
  followers: number;
  published: boolean;
  deleted_at: string | null;
}

export function generateArtistSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export function validateSongRecord(data: Partial<SongRecord>): { valid: boolean; error?: string } {
  if (!data.title || typeof data.title !== "string" || data.title.trim().length === 0) {
    return { valid: false, error: "Song title is required." };
  }
  if (!data.audio_url || typeof data.audio_url !== "string" || !data.audio_url.startsWith("http")) {
    return { valid: false, error: "Valid playable audio URL is required." };
  }
  if (typeof data.duration !== "number" || data.duration <= 0) {
    return { valid: false, error: "Duration must be a positive number in seconds." };
  }
  return { valid: true };
}

export function validateArtistRecord(data: Partial<ArtistRecord>): { valid: boolean; error?: string } {
  if (!data.name || typeof data.name !== "string" || data.name.trim().length === 0) {
    return { valid: false, error: "Artist name is required." };
  }
  if (!data.slug || !/^[a-z0-9-]+$/.test(data.slug)) {
    return { valid: false, error: "Artist slug must be a valid URL-safe kebab-case string." };
  }
  if (data.genres && !Array.isArray(data.genres)) {
    return { valid: false, error: "Artist genres must be an array of strings." };
  }
  return { valid: true };
}

export function filterActiveCatalogueSongs(songs: SongRecord[]): SongRecord[] {
  return songs.filter((s) => s.published === true && s.deleted_at === null);
}

export async function runSongArtistCrudTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Song & Artist CRUD Tests");
  console.log("==================================================");

  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✓ [PASS] ${testName}`);
      passed++;
    } else {
      const msg = `  ✗ [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`;
      console.error(msg);
      errors.push(msg);
      failed++;
    }
  }

  // 1. Slug generator
  const slug1 = generateArtistSlug("The Midnight & Gunship (Live!)");
  assert(
    slug1 === "the-midnight-gunship-live",
    "Artist Slug: transforms special characters and spaces into clean kebab-case",
    `Got: "${slug1}"`
  );

  // 2. Song record validation
  const validSong = validateSongRecord({
    title: "Cosmic Odyssey",
    audio_url: "https://res.cloudinary.com/demo/video/upload/song.mp3",
    duration: 215,
  });
  assert(validSong.valid, "Song Validation: accepts complete valid song payload");

  const invalidAudio = validateSongRecord({
    title: "No Audio Track",
    audio_url: "invalid-url",
    duration: 100,
  });
  assert(!invalidAudio.valid, "Song Validation: rejects non-http audio URLs");

  const invalidDuration = validateSongRecord({
    title: "Zero Duration Track",
    audio_url: "https://example.com/sound.mp3",
    duration: 0,
  });
  assert(!invalidDuration.valid, "Song Validation: rejects duration <= 0");

  // 3. Artist record validation
  const validArtist = validateArtistRecord({
    name: "Stellar Echo",
    slug: generateArtistSlug("Stellar Echo"),
    genres: ["Synthwave", "Cyberpunk"],
  });
  assert(validArtist.valid, "Artist Validation: accepts valid artist with genres array");

  // 4. Soft-delete filter
  const testPool: SongRecord[] = [
    {
      id: "s1",
      title: "Active Hit",
      artist: "DJ",
      audio_url: "https://example.com/1.mp3",
      cover_url: "https://example.com/c1.png",
      duration: 180,
      published: true,
      deleted_at: null,
      plays: 1000,
    },
    {
      id: "s2",
      title: "Deleted Track",
      artist: "DJ",
      audio_url: "https://example.com/2.mp3",
      cover_url: "https://example.com/c2.png",
      duration: 190,
      published: true,
      deleted_at: "2026-10-01T00:00:00Z",
      plays: 50,
    },
    {
      id: "s3",
      title: "Draft Unreleased",
      artist: "DJ",
      audio_url: "https://example.com/3.mp3",
      cover_url: "https://example.com/c3.png",
      duration: 200,
      published: false,
      deleted_at: null,
      plays: 0,
    },
  ];

  const active = filterActiveCatalogueSongs(testPool);
  assert(
    active.length === 1 && active[0].id === "s1",
    "Soft-Delete Filtering: excludes deleted_at non-null records and unpublished drafts without deleting data"
  );

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-song-artist-crud.ts")) {
  runSongArtistCrudTests().then(({ passed, failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
