/**
 * Test Suite: Login-Required Music Playback System
 *
 * Covers:
 * 1. Pending playback storage, restoration, expiration, and login cancellation
 * 2. Redirect loop prevention & safe redirect URL resolution (/user/login, /user/signup, /role)
 * 3. Server-side playback HMAC token generation, user/song binding, tamper & expiry rejection
 * 4. Song ID validation & guest media URL redaction (keeping public metadata accessible)
 */

import { getSafeRedirectUrl } from "../../src/lib/auth/redirect";
import {
  clearPendingPlayback,
  consumeLoginCancellationIfUnauthenticated,
  isAuthRoutePath,
  markLoginPageVisited,
  PENDING_PLAYBACK_STORAGE_KEY,
  PENDING_PLAYBACK_TTL_MS,
  readPendingPlayback,
  savePendingPlayback,
  usePlaybackAuthStore,
} from "../../src/lib/stores/playbackAuthStore";
import {
  createPlaybackToken,
  isValidSongIdFormat,
  redactSongMediaForGuest,
  verifyPlaybackToken,
} from "../../src/lib/playback/token";

function createMockSessionStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => {
      map.clear();
    },
  };
}

export async function runLoginRequiredPlaybackTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Login-Required Playback System Tests");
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

  // Ensure deterministic signing secret in test environment
  const prevSecret = process.env.PLAYBACK_TOKEN_SECRET;
  process.env.PLAYBACK_TOKEN_SECRET = "tunex_test_playback_secret_key_2026";

  // Setup mock window + sessionStorage
  const mockStorage = createMockSessionStorage();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    location: { origin: "http://localhost:3000" },
    sessionStorage: mockStorage,
  };

  try {
    // 1. Pending playback persistence & reading
    clearPendingPlayback();
    const saved = savePendingPlayback({
      songId: "song-123",
      songTitle: "Midnight Cyber",
      collectionIds: ["song-123", "song-456"],
      startIndex: 0,
      originPath: "/albums/cyber-hits",
    });

    const loaded = readPendingPlayback();
    assert(
      Boolean(
        saved &&
          loaded &&
          loaded.songId === "song-123" &&
          loaded.originPath === "/albums/cyber-hits" &&
          loaded.requestNonce === saved.requestNonce
      ),
      "Pending Playback Storage: saves and restores song ID, collection, and origin path"
    );

    // 2. Duplicate prevention nonce tracking
    const authStore = usePlaybackAuthStore.getState();
    assert(
      !authStore.hasHandledNonce(saved!.requestNonce),
      "Duplicate Prevention: fresh request nonce is initially unhandled"
    );
    authStore.markNonceHandled(saved!.requestNonce);
    assert(
      usePlaybackAuthStore.getState().hasHandledNonce(saved!.requestNonce),
      "Duplicate Prevention: handled nonce is marked to prevent duplicate playback"
    );

    // 3. Login cancellation clears pending playback when guest returns to non-auth route
    markLoginPageVisited();
    assert(
      consumeLoginCancellationIfUnauthenticated("/user/login") === false &&
        readPendingPlayback() !== null,
      "Login Flow: preserves pending playback while user is still on /user/login"
    );
    assert(
      consumeLoginCancellationIfUnauthenticated("/albums/cyber-hits") === true &&
        readPendingPlayback() === null,
      "Login Cancellation: clears pending playback if guest cancels login and returns to browsing"
    );

    // 4. Expired pending playback is automatically rejected
    savePendingPlayback({
      songId: "song-expired",
      originPath: "/",
    });
    const rawExpired = JSON.parse(mockStorage.getItem(PENDING_PLAYBACK_STORAGE_KEY)!);
    rawExpired.createdAt = Date.now() - PENDING_PLAYBACK_TTL_MS - 1000;
    mockStorage.setItem(PENDING_PLAYBACK_STORAGE_KEY, JSON.stringify(rawExpired));
    assert(
      readPendingPlayback() === null,
      "Pending Expiration: discards expired pending playback requests (> 15 min)"
    );

    // 5. Auth route detection & redirect loop safety
    assert(
      isAuthRoutePath("/user/login") &&
        isAuthRoutePath("/user/signup") &&
        isAuthRoutePath("/role") &&
        !isAuthRoutePath("/artists/arijit"),
      "Auth Route Detection: identifies auth routes without blocking public browsing routes"
    );

    assert(
      getSafeRedirectUrl("/user/login?redirect_url=/") === "/" &&
        getSafeRedirectUrl("/user/signup") === "/" &&
        getSafeRedirectUrl("/role") === "/" &&
        getSafeRedirectUrl("//evil.com/steal") === "/" &&
        getSafeRedirectUrl("https://evil.com/phish") === "/" &&
        getSafeRedirectUrl("/artists/neon-pulse?tab=songs") === "/artists/neon-pulse?tab=songs",
      "Redirect Loop & Open-Redirect Guard: blocks auth loops & external redirects while keeping valid destinations"
    );

    // 6. Song ID validation
    assert(
      isValidSongIdFormat("550e8400-e29b-41d4-a716-446655440000") &&
        isValidSongIdFormat("local-1") &&
        !isValidSongIdFormat("") &&
        !isValidSongIdFormat("../etc/passwd") &&
        !isValidSongIdFormat("song with spaces"),
      "Server Song ID Validation: accepts valid IDs and rejects malformed/traversal inputs"
    );

    // 7. Server-side HMAC playback token verification
    const { token } = createPlaybackToken("user_abc", "song-123", 300);
    assert(
      verifyPlaybackToken(token, "user_abc", "song-123") === true,
      "Playback Token: verifies valid user-and-song-bound HMAC token"
    );
    assert(
      verifyPlaybackToken(token, "user_other", "song-123") === false &&
        verifyPlaybackToken(token, "user_abc", "song-999") === false &&
        verifyPlaybackToken(`${token.slice(0, -4)}zzzz`, "user_abc", "song-123") === false,
      "Playback Token Security: rejects mismatched user, mismatched song, or tampered signature"
    );

    const expiredToken = createPlaybackToken("user_abc", "song-123", -5).token;
    assert(
      verifyPlaybackToken(expiredToken, "user_abc", "song-123") === false,
      "Playback Token Expiry: rejects expired playback tokens"
    );

    // 8. Guest media URL redaction preserves metadata
    const redacted = redactSongMediaForGuest({
      id: "song-1",
      title: "Midnight Pulse",
      artist: "Cyber Artist",
      cover_url: "https://cdn.example.com/cover.jpg",
      audio_url: "https://cdn.example.com/secret-audio.mp3",
      video_url: "https://cdn.example.com/secret-video.mp4",
      audio_public_id: "tunex/songs/audio/secret",
      duration: 210,
      has_video: true,
    });
    assert(
      redacted.audio_url === null &&
        redacted.video_url === null &&
        redacted.audio_public_id === null &&
        redacted.has_audio === true &&
        redacted.has_video === true &&
        redacted.title === "Midnight Pulse" &&
        redacted.cover_url === "https://cdn.example.com/cover.jpg",
      "Guest Media Redaction: strips audio/video URLs while preserving public browsing metadata"
    );
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
    if (prevSecret === undefined) {
      delete process.env.PLAYBACK_TOKEN_SECRET;
    } else {
      process.env.PLAYBACK_TOKEN_SECRET = prevSecret;
    }
  }

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-login-required-playback.ts")) {
  runLoginRequiredPlaybackTests().then(({ failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
