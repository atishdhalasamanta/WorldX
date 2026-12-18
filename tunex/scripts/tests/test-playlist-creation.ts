/**
 * Test Suite: Playlist Creation & Management
 *
 * Covers:
 * - Playlist schema and field validations
 * - Title length constraints and trimming
 * - Privacy flag defaults (is_public)
 * - Track ordering and position sequencing in playlist_songs
 * - Duplicate track protection
 * - Collaborator authorization checks (owner vs collaborator)
 */

import { diagnoseApiError } from "../../src/lib/diagnostics";

export interface PlaylistInput {
  title: string;
  description?: string;
  is_public?: boolean;
  cover_url?: string;
  user_id: string;
}

export interface PlaylistSongItem {
  playlist_id: string;
  song_id: string;
  position: number;
}

export function validatePlaylistInput(input: Partial<PlaylistInput>): { valid: boolean; error?: string; data?: PlaylistInput } {
  if (!input.title || typeof input.title !== "string" || input.title.trim().length === 0) {
    return { valid: false, error: "Playlist title is required." };
  }

  const trimmedTitle = input.title.trim();
  if (trimmedTitle.length > 100) {
    return { valid: false, error: "Playlist title must be 100 characters or fewer." };
  }

  if (input.description && input.description.length > 500) {
    return { valid: false, error: "Description must be 500 characters or fewer." };
  }

  if (!input.user_id || typeof input.user_id !== "string") {
    return { valid: false, error: "Valid creator user ID is required." };
  }

  return {
    valid: true,
    data: {
      title: trimmedTitle,
      description: input.description?.trim() || undefined,
      is_public: input.is_public ?? false,
      cover_url: input.cover_url || undefined,
      user_id: input.user_id.trim(),
    },
  };
}

export function buildPlaylistTracks(songIds: string[], playlistId: string): PlaylistSongItem[] {
  const seen = new Set<string>();
  const items: PlaylistSongItem[] = [];

  for (const songId of songIds) {
    const cleanId = String(songId).trim();
    if (!cleanId || seen.has(cleanId)) continue;
    seen.add(cleanId);
    items.push({
      playlist_id: playlistId,
      song_id: cleanId,
      position: items.length + 1,
    });
  }

  return items;
}

export function canUserEditPlaylist(
  userId: string,
  playlist: { user_id: string; collaborators?: Array<{ user_id: string; role: string }> }
): boolean {
  if (playlist.user_id === userId) return true;
  if (!playlist.collaborators) return false;
  return playlist.collaborators.some(
    (c) => c.user_id === userId && (c.role === "editor" || c.role === "admin")
  );
}

export async function runPlaylistCreationTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Playlist Creation & Management Tests");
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

  // 1. Valid playlist creation
  const validRes = validatePlaylistInput({
    title: "  Midnight Synthwave 2026  ",
    description: "Deep retrofuturistic sounds",
    is_public: true,
    user_id: "usr_mock_123",
  });
  assert(
    validRes.valid && validRes.data?.title === "Midnight Synthwave 2026" && validRes.data.is_public === true,
    "Valid Playlist Payload: trims whitespace and preserves public status"
  );

  // 2. Reject empty title
  const emptyTitleRes = validatePlaylistInput({ title: "   ", user_id: "usr_mock_123" });
  assert(!emptyTitleRes.valid && Boolean(emptyTitleRes.error), "Validation: rejects empty playlist title");

  // 3. Reject title over 100 characters
  const longTitleRes = validatePlaylistInput({ title: "A".repeat(105), user_id: "usr_mock_123" });
  assert(!longTitleRes.valid, "Validation: enforces max 100 char limit on title");

  // 4. Track positioning and duplicate deduplication
  const rawSongs = ["song_1", "song_2", "song_1", "song_3", "song_2"];
  const tracks = buildPlaylistTracks(rawSongs, "pl_001");
  assert(
    tracks.length === 3 &&
      tracks[0].position === 1 &&
      tracks[1].position === 2 &&
      tracks[2].position === 3 &&
      tracks[0].song_id === "song_1" &&
      tracks[1].song_id === "song_2" &&
      tracks[2].song_id === "song_3",
    "Playlist Tracks Sequencer: deduplicates duplicate songs and assigns monotonic position numbers"
  );

  // 5. Collaborator permissions
  const mockPlaylist = {
    user_id: "owner_usr",
    collaborators: [{ user_id: "collab_editor", role: "editor" }, { user_id: "collab_viewer", role: "viewer" }],
  };
  assert(
    canUserEditPlaylist("owner_usr", mockPlaylist) === true &&
      canUserEditPlaylist("collab_editor", mockPlaylist) === true &&
      canUserEditPlaylist("collab_viewer", mockPlaylist) === false &&
      canUserEditPlaylist("random_guest", mockPlaylist) === false,
    "Authorization: permits owner and editors to mutate playlist, denies viewers and unauthorized users"
  );

  // 6. Diagnostics on API failures
  const diagAuth = diagnoseApiError(new Error("Unauthorized"), "/api/playlists", 401);
  assert(
    diagAuth.category === "AUTH" && diagAuth.code === "API_UNAUTHENTICATED",
    "Playlist API Diagnostics: translates 401 response into actionable auth diagnostic"
  );

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-playlist-creation.ts")) {
  runPlaylistCreationTests().then(({ passed, failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
