/**
 * TuneX Master Test Suite Runner
 *
 * Runs repeatable, automated tests covering:
 * 1. Homepage search & sanitization
 * 2. Playlist creation & collaborator authorization
 * 3. Song & Artist CRUD schema integrity & soft-delete safety
 * 4. Upload handling, size boundaries & security
 * 5. Player state machine, queue, sleep timer & persistent preferences
 * 6. Authentication & authorization token verification
 * 7. Responsive layout breakpoints & mobile gestures
 */

import { runHomepageSearchTests } from "./tests/test-homepage-search";
import { runPlaylistCreationTests } from "./tests/test-playlist-creation";
import { runSongArtistCrudTests } from "./tests/test-song-artist-crud";
import { runUploadHandlingTests } from "./tests/test-upload-handling";
import { runPlayerStateTests } from "./tests/test-player-state";
import { runAuthAuthzTests } from "./tests/test-auth-authz";
import { runResponsiveLayoutsTests } from "./tests/test-responsive-layouts";
import { runDeviceSessionTests } from "./tests/test-device-session";
import { runLoginRequiredPlaybackTests } from "./tests/test-login-required-playback";
import { runVideoModeTests } from "./tests/test-video-mode";
import { runEcosystemFeatureTests } from "./tests/test-ecosystem-features";
import { runArtistAutoDetectionTests } from "./tests/test-artist-auto-detection";
import { runSongCreditsTests } from "./tests/test-song-credits";
import { runAuthStabilityTests } from "./tests/test-auth-stability";

async function runAllTests() {
  console.log("==================================================================");
  console.log("             TUNEX PRODUCTION VERIFICATION TEST SUITE             ");
  console.log("==================================================================");

  const startTime = Date.now();
  let totalPassed = 0;
  let totalFailed = 0;
  const allErrors: string[] = [];

  const suites = [
    { name: "Homepage Search & Sanitization", fn: runHomepageSearchTests },
    { name: "Playlist Creation & Authorization", fn: runPlaylistCreationTests },
    { name: "Song / Artist CRUD & Schema Integrity", fn: runSongArtistCrudTests },
    { name: "Upload Handling & MIME Security", fn: runUploadHandlingTests },
    { name: "Player State, Sleep Timer & Preferences", fn: runPlayerStateTests },
    { name: "Auth HMAC & Authorization Roles", fn: runAuthAuthzTests },
    { name: "Device Session & Automatic Expiration", fn: runDeviceSessionTests },
    { name: "Login-Required Music Playback System", fn: runLoginRequiredPlaybackTests },
    { name: "Video Mode & Audio/Video Synchronization", fn: runVideoModeTests },
    { name: "Next-Gen Ecosystem Features (Mood, AudioLab, Search, Personalization)", fn: runEcosystemFeatureTests },
    { name: "Artist Auto-Detection, Normalization & Enrichment Guards", fn: runArtistAutoDetectionTests },
    { name: "Song Credits & Contributors System", fn: runSongCreditsTests },
    { name: "Auth Stability, Route Protection & Diagnostics", fn: runAuthStabilityTests },
    { name: "Responsive Layouts & Touch Breakpoints", fn: runResponsiveLayoutsTests },
  ];

  for (const suite of suites) {
    try {
      const result = await suite.fn();
      totalPassed += result.passed;
      totalFailed += result.failed;
      allErrors.push(...result.errors);
    } catch (err) {
      console.error(`Error running suite ${suite.name}:`, err);
      totalFailed++;
      allErrors.push(`Suite Exception in ${suite.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const durationMs = Date.now() - startTime;

  console.log("\n==================================================================");
  console.log("                        TEST SUMMARY                              ");
  console.log("==================================================================");
  console.log(`Total Passed: ${totalPassed}`);
  console.log(`Total Failed: ${totalFailed}`);
  console.log(`Execution Time: ${(durationMs / 1000).toFixed(2)}s`);

  if (totalFailed > 0) {
    console.error("\nFailed Tests:");
    allErrors.forEach((e) => console.error(e));
    console.log("==================================================================");
    process.exit(1);
  } else {
    console.log("\nAll test suites passed successfully! 🚀");
    console.log("==================================================================");
    process.exit(0);
  }
}

runAllTests();
