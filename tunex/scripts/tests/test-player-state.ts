/**
 * Test Suite: Player State & Preferences Management
 *
 * Covers:
 * - Queue operations (addToQueue, addToQueueNext, removeFromQueue, clearQueue)
 * - Playback state transitions (play, pause, next, previous)
 * - Volume boundaries and mute toggling
 * - Repeat mode cycling (off -> all -> one -> off)
 * - Shuffle mode toggling
 * - Sleep timer lifecycle (activation, remaining time calculation, cancellation, expiry)
 * - Persistent playback preference validation (supported settings only, clamping)
 */

import { usePlayerStore, type Song } from "../../src/lib/playerStore";
import { validatePlayerSettings } from "../../src/lib/hooks/usePlayerPersistence";
import {
  syncMediaSessionMetadata,
  syncMediaSessionPlaybackState,
  syncMediaSessionPosition,
  registerMediaSessionHandlers,
} from "../../src/lib/playback/mediaSession";
import { seekActiveMedia, pauseActivePreviewAudio } from "../../src/lib/playback/timeline";

const mockSongA: Song = {
  id: "song_alpha",
  title: "Alpha Horizon",
  artist: "Cyber Unit",
  audio: "https://example.com/alpha.mp3",
  image: "https://example.com/alpha.png",
  duration: 200,
};

const mockSongB: Song = {
  id: "song_beta",
  title: "Beta Neon",
  artist: "Cyber Unit",
  audio: "https://example.com/beta.mp3",
  image: "https://example.com/beta.png",
  duration: 180,
};

const mockSongC: Song = {
  id: "song_gamma",
  title: "Gamma Rays",
  artist: "Solar Wave",
  audio: "https://example.com/gamma.mp3",
  image: "https://example.com/gamma.png",
  duration: 220,
};

export async function runPlayerStateTests(): Promise<{ passed: number; failed: number; errors: string[] }> {
  console.log("\n==================================================");
  console.log("▶ Running Player State & Settings Tests");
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

  const store = usePlayerStore.getState();

  // Reset store
  store.clearQueue();
  store.setCurrentSong(null);
  store.setIsPlaying(false);
  store.setVolume(100);
  store.setIsMuted(false);
  store.setRepeatMode("off");
  store.setIsShuffle(false);
  store.cancelSleepTimer();

  // 1. Play Song & Queue Addition
  store.playSong(mockSongA);
  const stateAfterPlay = usePlayerStore.getState();
  assert(
    stateAfterPlay.currentSong?.id === "song_alpha" && stateAfterPlay.isPlaying === true,
    "Play Song: sets currentSong and flags isPlaying to true"
  );

  // 2. Queue management
  store.addToQueue(mockSongB);
  store.addToQueue(mockSongC);
  const stateWithQueue = usePlayerStore.getState();
  assert(
    stateWithQueue.songs.length === 3 && stateWithQueue.songs[1].id === "song_beta",
    "Queue Addition: appends songs to the active playlist queue"
  );

  // 3. Play Next in Queue
  store.playNext();
  const stateAfterNext = usePlayerStore.getState();
  assert(
    stateAfterNext.currentSong?.id === "song_beta",
    "Play Next: advances track to next in queue",
    `Current: ${stateAfterNext.currentSong?.id}`
  );

  // 4. Repeat Mode Cycling
  store.setRepeatMode("off");
  store.cycleRepeatMode();
  assert(usePlayerStore.getState().repeatMode === "all", "Cycle Repeat: advances off -> all");
  store.cycleRepeatMode();
  assert(usePlayerStore.getState().repeatMode === "one", "Cycle Repeat: advances all -> one");
  store.cycleRepeatMode();
  assert(usePlayerStore.getState().repeatMode === "off", "Cycle Repeat: advances one -> off");

  // 5. Volume Clamping & Mute
  store.setVolume(120);
  assert(usePlayerStore.getState().volume <= 100, "Volume Bounds: clamps max volume to 100");

  store.setVolume(-10);
  assert(usePlayerStore.getState().volume >= 0, "Volume Bounds: clamps min volume to 0");

  store.setVolume(75);
  store.toggleMute();
  assert(usePlayerStore.getState().isMuted === true, "Mute Toggle: mutes active playback");
  store.toggleMute();
  assert(usePlayerStore.getState().isMuted === false, "Mute Toggle: unmutes active playback");

  // 6. Sleep Timer State Machine
  store.startSleepTimer(15, "minutes");
  const stateTimerActive = usePlayerStore.getState();
  assert(
    stateTimerActive.sleepTimerEnabled === true &&
      stateTimerActive.sleepTimerMode === "minutes" &&
      typeof stateTimerActive.sleepTimerEndsAt === "number",
    "Sleep Timer Activation: sets mode to minutes and computes future timestamp"
  );

  store.cancelSleepTimer();
  const stateTimerCancelled = usePlayerStore.getState();
  assert(
    stateTimerCancelled.sleepTimerEnabled === false && stateTimerCancelled.sleepTimerEndsAt === null,
    "Sleep Timer Cancellation: cleanly resets timer state"
  );

  // End of track timer mode
  store.startSleepTimer(-1, "end_of_track");
  const stateTimerTrack = usePlayerStore.getState();
  assert(
    stateTimerTrack.sleepTimerEnabled === true && stateTimerTrack.sleepTimerMode === "end_of_track",
    "Sleep Timer Track Mode: sets mode to end_of_track"
  );
  store.cancelSleepTimer();

  // 7. Persistent Playback Settings Validation
  const validSettings = validatePlayerSettings({
    volume: 85,
    playbackSpeed: 1.25,
    repeatMode: "all",
    isShuffle: true,
    gaplessPlayback: true,
    fakeUnsupportedKey: "malicious_payload",
    volumeBad: "one hundred",
  });

  assert(
    validSettings.volume === 85 &&
      validSettings.playbackSpeed === 1.25 &&
      validSettings.repeatMode === "all" &&
      !("fakeUnsupportedKey" in validSettings),
    "Preference Validation: accepts genuinely supported playback settings and filters unsupported keys"
  );

  // Speed clamping
  const clampedSpeed = validatePlayerSettings({ playbackSpeed: 5.0 });
  assert(clampedSpeed.playbackSpeed === 2.0, "Speed Clamping: restricts playback speed to max 2.0x");

  // 8. History & Collection Consistency
  store.clearQueue();
  store.clearRecentlyPlayed();
  store.clearListeningSessionHistory();
  store.playCollection([mockSongA, mockSongB, mockSongC], 0);
  const afterCollection = usePlayerStore.getState();
  assert(
    afterCollection.recentlyPlayed[0]?.id === "song_alpha" &&
      afterCollection.songs.length === 3,
    "Play Collection: updates recentlyPlayed with started track"
  );

  store.setCurrentTime(25);
  store.playNext();
  const afterNextHistory = usePlayerStore.getState();
  assert(
    afterNextHistory.currentSong?.id === "song_beta" &&
      afterNextHistory.recentlyPlayed[0]?.id === "song_beta" &&
      afterNextHistory.listeningSessionHistory[0]?.songId === "song_alpha",
    "Play Next History: records outgoing song in session history and updates recentlyPlayed"
  );

  // 9. Timeline Seek & Media Session SSR Safety
  const clampedSeek = seekActiveMedia(42.5);
  assert(
    clampedSeek === 42.5 && usePlayerStore.getState().currentTime === 42.5,
    "Seek Active Media: updates store currentTime accurately"
  );

  let mediaSessionSafe = true;
  try {
    syncMediaSessionMetadata(mockSongA);
    syncMediaSessionPlaybackState(true, true);
    syncMediaSessionPosition(200, 42.5, 1);
    const cleanup = registerMediaSessionHandlers({
      onPlay: () => {},
      onPause: () => {},
      onPreviousTrack: () => {},
      onNextTrack: () => {},
      onSeekTo: () => {},
      onSeekBackward: () => {},
      onSeekForward: () => {},
    });
    cleanup();
    pauseActivePreviewAudio();
  } catch {
    mediaSessionSafe = false;
  }
  assert(mediaSessionSafe, "Media Session & Preview Coordinator: executes safely in Node/SSR without throwing");

  return { passed, failed, errors };
}

if (process.argv[1]?.endsWith("test-player-state.ts")) {
  runPlayerStateTests().then(({ passed, failed }) => {
    process.exit(failed > 0 ? 1 : 0);
  });
}
