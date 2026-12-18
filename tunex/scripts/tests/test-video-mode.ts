/**
 * Test Suite: Video Mode Delivery, Synchronization & Fullscreen State Transitions
 *
 * Covers:
 * - Supabase video URL, Cloudinary video_public_id, song_video_sources & YouTube resolution
 * - Stale videoSources isolation across queue transitions
 * - Video Unavailable resolution for audio-only songs
 * - PlayerStore startInVideoMode, mode transitions without restarting song, and queue next/prev sync
 */

import { usePlayerStore, type Song, type SongVideoSource } from "../../src/lib/playerStore";
import { mapDbSongToPlayer } from "../../src/lib/player/mapSongToPlayer";
import { resolveSongVideoInfo } from "../../src/lib/video/resolver";

export async function runVideoModeTests(): Promise<{
  passed: number;
  failed: number;
  errors: string[];
}> {
  console.log("\n==================================================");
  console.log("▶ Running Video Mode & Playback Sync Tests");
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

  const prevCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = "tunex-test-cloud";

  try {
    // 1. Direct Supabase / HTTPS video URL mapping
    const dbSongDirect = mapDbSongToPlayer({
      id: "vid-1",
      title: "Neon Horizon",
      artist: "Cyber Pulse",
      audio_url: "https://cdn.example.com/neon.mp3",
      video_url: "https://cdn.example.com/neon.mp4",
      has_video: true,
      duration: 210,
    });
    assert(
      dbSongDirect.hasVideo === true &&
        dbSongDirect.videoUrl === "https://cdn.example.com/neon.mp4",
      "Video Mapping: resolves direct video_url and hasVideo=true"
    );

    // 2. Cloudinary video_public_id delivery fallback when video_url is omitted
    const dbSongCloudinary = mapDbSongToPlayer({
      id: "vid-2",
      title: "Indigo Surge",
      artist: "Astral Echo",
      audio_url: "https://cdn.example.com/indigo.mp3",
      video_public_id: "tunex/videos/indigo_surge",
      has_video: true,
    });
    assert(
      dbSongCloudinary.hasVideo === true &&
        Boolean(dbSongCloudinary.videoUrl?.includes("res.cloudinary.com/tunex-test-cloud/video/upload/")) &&
        Boolean(dbSongCloudinary.videoUrl?.includes("tunex/videos/indigo_surge")),
      "Cloudinary Delivery: builds video delivery URL from video_public_id",
      `Got: ${dbSongCloudinary.videoUrl}`
    );

    // 3. Audio-only song resolves to Video Unavailable
    const dbSongAudioOnly = mapDbSongToPlayer({
      id: "aud-1",
      title: "Silent Orbit",
      artist: "Void Drift",
      audio_url: "https://cdn.example.com/orbit.mp3",
      has_video: false,
    });
    const audioOnlyInfo = resolveSongVideoInfo(
      dbSongAudioOnly as Partial<Song> & Record<string, unknown>
    );
    assert(
      dbSongAudioOnly.hasVideo === false &&
        audioOnlyInfo.hasVideo === false &&
        audioOnlyInfo.videoUrl === "",
      "Video Unavailable: audio-only song has hasVideo=false and empty videoUrl"
    );

    // 4. YouTube video resolution
    const dbSongYouTube = mapDbSongToPlayer({
      id: "yt-1",
      title: "Starlight Live",
      artist: "Nova",
      audio_url: "https://cdn.example.com/starlight.mp3",
      youtube_video_id: "dQw4w9WgXcQ",
      video_source_type: "youtube",
    });
    const ytInfo = resolveSongVideoInfo(
      dbSongYouTube as Partial<Song> & Record<string, unknown>
    );
    assert(
      ytInfo.hasVideo === true &&
        ytInfo.isYouTube === true &&
        ytInfo.youtubeId === "dQw4w9WgXcQ" &&
        Boolean(ytInfo.embedUrl?.includes("youtube.com/embed/dQw4w9WgXcQ")),
      "YouTube Video: detects youtube_video_id and builds embed URL"
    );

    // 5. Quality selection & stale videoSources isolation
    const mockSources: SongVideoSource[] = [
      {
        id: "src-1",
        song_id: "vid-1",
        quality: "720p",
        video_url: "https://cdn.example.com/neon-720p.mp4",
        cloudinary_public_id: null,
        format: "mp4",
        width: 1280,
        height: 720,
        bitrate: 2500,
        is_default: true,
        created_at: "",
        updated_at: "",
      },
      {
        id: "src-2",
        song_id: "vid-1",
        quality: "1080p",
        video_url: "https://cdn.example.com/neon-1080p.mp4",
        cloudinary_public_id: null,
        format: "mp4",
        width: 1920,
        height: 1080,
        bitrate: 5000,
        is_default: false,
        created_at: "",
        updated_at: "",
      },
    ];
    const selected1080 = resolveSongVideoInfo(
      dbSongDirect as Partial<Song> & Record<string, unknown>,
      mockSources,
      "1080p"
    );
    const staleSourcesForAudioOnly = resolveSongVideoInfo(
      dbSongAudioOnly as Partial<Song> & Record<string, unknown>,
      mockSources,
      "1080p"
    );
    assert(
      selected1080.videoUrl === "https://cdn.example.com/neon-1080p.mp4",
      "Quality Selection: picks matching 1080p video source"
    );
    assert(
      staleSourcesForAudioOnly.hasVideo === false &&
        staleSourcesForAudioOnly.videoUrl === "",
      "Source Isolation: ignores videoSources belonging to another song_id"
    );

    // 6. Store: startInVideoMode & queue transitions
    const store = usePlayerStore.getState();
    store.clearQueue();
    store.setVideoSources(mockSources);
    store.playSong(dbSongDirect, { openFullScreen: true, startInVideoMode: true });

    let state = usePlayerStore.getState();
    assert(
      state.isFullScreen === true &&
        state.activeFullscreenMode === "video" &&
        state.playerMode === "video" &&
        state.isPlaying === true,
      "Store startInVideoMode: opens fullscreen in video mode for song with video"
    );

    // Simulate playback progress & switching Audio <-> Video without resetting currentTime
    store.setCurrentTime(67.5);
    store.setActiveFullscreenMode("audio");
    store.setPlayerMode("audio");
    state = usePlayerStore.getState();
    assert(
      state.currentTime === 67.5 && state.playerMode === "audio",
      "Mode Switch: switching Video -> Audio preserves currentTime (no unexpected restart)"
    );

    store.setActiveFullscreenMode("video");
    store.setPlayerMode("video");
    state = usePlayerStore.getState();
    assert(
      state.currentTime === 67.5 && state.playerMode === "video",
      "Mode Switch: switching Audio -> Video preserves currentTime"
    );

    // 7. Queue transition from video song -> audio-only song -> Cloudinary video song
    store.addToQueue(dbSongAudioOnly);
    store.addToQueue(dbSongCloudinary);
    store.playNext();
    state = usePlayerStore.getState();
    assert(
      state.currentSong?.id === "aud-1" &&
        state.activeFullscreenMode === "video" &&
        state.playerMode === "audio" &&
        state.videoSources.length === 0 &&
        state.getEffectiveVideoUrl() === "",
      "Queue Next (No Video): stays in Video tab (for Video Unavailable UI), switches playerMode to audio, clears stale sources"
    );

    store.playNext();
    state = usePlayerStore.getState();
    assert(
      state.currentSong?.id === "vid-2" &&
        state.activeFullscreenMode === "video" &&
        state.playerMode === "video" &&
        state.getEffectiveVideoUrl().includes("tunex/videos/indigo_surge"),
      "Queue Next (Has Video): automatically resumes video playback on Cloudinary video song"
    );

    store.playPrevious();
    state = usePlayerStore.getState();
    assert(
      state.currentSong?.id === "aud-1" && state.playerMode === "audio",
      "Queue Previous: properly restores audio playerMode when stepping back to audio-only song"
    );

    // 8. Fullscreen close from video mode -> audio handover & reopen mode memory
    store.playSong(dbSongDirect, { openFullScreen: true, startInVideoMode: true });
    store.setCurrentTime(42.25);
    store.closeFullScreen();
    state = usePlayerStore.getState();
    assert(
      state.isFullScreen === false &&
        state.playerMode === "audio" &&
        state.lastFullscreenMode === "video" &&
        state.currentTime === 42.25,
      "Fullscreen Close (Video -> Audio Handover): switches playerMode to audio, remembers lastFullscreenMode=video, preserves currentTime"
    );

    store.openFullScreen();
    state = usePlayerStore.getState();
    assert(
      state.isFullScreen === true &&
        state.activeFullscreenMode === "video" &&
        state.playerMode === "video",
      "Fullscreen Reopen Memory: restores video fullscreen mode when reopening on a video track"
    );
  } finally {
    if (prevCloudName === undefined) {
      delete process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    } else {
      process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = prevCloudName;
    }
  }

  return { passed, failed, errors };
}
