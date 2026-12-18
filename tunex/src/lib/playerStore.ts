import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { resolveSongVideoInfo } from "@/lib/video/resolver";

export type LyricsType = "plain" | "lrc";

export type RepeatMode = "off" | "all" | "one";

export type EqPreset =
  | "flat"
  | "bass_boost"
  | "pop"
  | "rock"
  | "balanced"
  | "vocal_clarity"
  | "acoustic"
  | "electronic"
  | "classical"
  | "custom";

export type ActiveFullscreenMode = "audio" | "video" | "lyrics" | "visualizer";

export type PlayerMode = "audio" | "video";

export type PlayerAppearanceMode = "dynamic" | "immersive" | "focus" | "visualizer";

export type VisualizerStyle = "bars" | "waveform" | "circular" | "spectrum" | "aurora" | "minimal";
export type SonicCanvasMode = "neon-pulse" | "aurora" | "cosmic-waves" | "spectrum-ring" | "minimal-motion";
export interface SongVideoSource {
  id: string;
  song_id: string;
  quality: string;
  video_url: string;
  cloudinary_public_id: string | null;
  format: string | null;
  width: number | null;
  height: number | null;
  bitrate: number | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  image: string;
  audio: string;
  album?: string;
  genre?: string;
  duration?: number;
  videoUrl?: string;
  videoThumbnail?: string;
  hasVideo?: boolean;
  videoDuration?: number;
  lyrics?: string;
  lyricsType?: LyricsType;
  hasLyrics?: boolean;
  romanizedLyrics?: string;
   isVerified?: boolean;
   isFeatured?: boolean;
   plays?: number;
   artists?: Array<{ id: string; name: string; slug: string; photo_url?: string }>;
   artist_ids?: string[];
  custom_theme?: Record<string, unknown> | null;
  theme_color?: string | null;
  audioPublicId?: string;
  videoPublicId?: string;
  coverPublicId?: string;
  themeColor?: string;
   videoUrlStoragePath?: string;
   audioUrlStoragePath?: string;
   coverStoragePath?: string;
   cover_url?: string;
   audio_url?: string;
   video_source_type?: "upload" | "youtube";
   youtube_video_id?: string;
   artist_id?: string;
   artist_slug?: string;
   album_id?: string;
   album_slug?: string;
   movie_id?: string;
   movie_slug?: string;
   movie_name?: string;
   language?: string;
   mood?: string;
   release_date?: string;
   created_at?: string;
 } 

export interface RadioSource {
  type: "song" | "artist" | "album" | "movie" | "playlist";
  id: string;
}

export type PlaybackContextType =
  | "collection"
  | "artist"
  | "album"
  | "playlist"
  | "search"
  | "genre"
  | "mood"
  | "recently_played";

export interface PlaybackContext {
  type: PlaybackContextType;
  id: string | null;
  ref: string | null;
}

export interface QueueEntry {
  id: string;
  songId: string;
  song: Song;
  isManual?: boolean;
  explanation?: RecommendationExplanation;
}

export interface RecommendationExplanation {
  reason: string;
  matchType: "artist" | "genre" | "language" | "album" | "mood" | "similar" | "trending";
  matchedValue?: string;
}

export interface SongWithExplanation extends Song {
  explanation?: RecommendationExplanation;
}

export interface ListeningSessionItem {
  songId: string;
  song: Song;
  playedAt: number;
  duration: number;
}

export interface PlayerState {
  songs: Song[];
  queueEntries: QueueEntry[];
  recentlyPlayed: Song[];
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isDownloading: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  autoplayEnabled: boolean;
  autoplayLoading: boolean;
  showLyrics: boolean;
  isTheaterMode: boolean;
  playerMode: PlayerMode;
  previousPlayerMode: PlayerMode;
  activeFullscreenMode: ActiveFullscreenMode;
  lastFullscreenMode: ActiveFullscreenMode;
  playbackSpeed: number;
  eqPreset: EqPreset;
  isFullScreen: boolean;
  volume: number;
  isMuted: boolean;
  crossfadeEnabled: boolean;
  crossfadeDuration: number;
  gaplessPlayback: boolean;
  isCrossfading: boolean;
  isPlaybackSettingsOpen: boolean;
  fullScreenMode: string;
  sleepTimerEnabled: boolean;
  sleepTimerMode: "off" | "minutes" | "end_of_track";
  sleepTimerDuration: number | null;
  sleepTimerStartedAt: number | null;
  sleepTimerEndsAt: number | null;
  sleepTimerRemaining: number | null;
  smartDJEnabled: boolean;
  currentSmartDJMode: string;
  radioEnabled: boolean;
  radioSource: RadioSource | null;
  moodRadioEnabled: boolean;
  currentMood: string | null;
  videoSources: SongVideoSource[];
  selectedVideoQuality: string;
  audioElement: HTMLAudioElement | null;
  activeLyricsLine: number;
  appearanceMode: PlayerAppearanceMode;
  visualizerStyle: VisualizerStyle;
  isSonicCanvasOpen: boolean;
  sonicCanvasMode: SonicCanvasMode;
  isAudioLabOpen: boolean;
  playbackContext: PlaybackContext | null;
  activeDeviceSessionId: string | null;
  tuneXFlowEnabled: boolean;
  tuneXFlowSource: RadioSource | null;
  tuneXFlowRecommendations: SongWithExplanation[];
  tuneXFlowLoading: boolean;
  personalizedRecommendationsEnabled: boolean;
  listeningSessionHistory: ListeningSessionItem[];
  isMiniPlayer: boolean;
  isKeyboardShortcutsOpen: boolean;
  isSongCreditsOpen: boolean;
  selectedCreditsSong: Song | null;
}

export interface PlayerActions {
  setSongs: (songs: Song[] | ((prev: Song[]) => Song[])) => void;
  setCurrentSong: (song: Song | null) => void;
  playSong: (song: Song, options?: { openFullScreen?: boolean; startInVideoMode?: boolean; context?: PlaybackContext }) => void;
  playCollection: (songs: Song[], startIndex?: number, context?: PlaybackContext) => void;
  togglePlay: () => void;
  setIsPlaying: (isPlaying: boolean) => void;
  playNext: () => void;
  playPrevious: () => void;
  setIsDownloading: (isDownloading: boolean) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  removeFromQueue: (entryId: string) => void;
  clearQueue: () => void;
  moveInQueue: (fromIndex: number, toIndex: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  shuffleQueue: () => void;
  toggleLyrics: () => void;
  setShowLyrics: (show: boolean) => void;
  toggleTheaterMode: () => void;
  setPlayerMode: (mode: PlayerMode) => void;
  setActiveFullscreenMode: (mode: ActiveFullscreenMode) => void;
  setPlaybackSpeed: (speed: number) => void;
  setEqPreset: (preset: EqPreset) => void;
  openFullScreen: () => void;
  closeFullScreen: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setIsMuted: (muted: boolean) => void;
  setIsShuffle: (shuffle: boolean) => void;
  setRepeatMode: (mode: RepeatMode) => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setAudioElement: (element: HTMLAudioElement | null) => void;
  setActiveLyricsLine: (line: number) => void;
  addToQueue: (song: Song, options?: { isManual?: boolean; explanation?: RecommendationExplanation }) => void;
  addToQueueNext: (song: Song, options?: { isManual?: boolean; explanation?: RecommendationExplanation }) => void;
  startSleepTimer: (minutes: number, mode: "minutes" | "end_of_track") => void;
  cancelSleepTimer: () => void;
  updateSleepTimerRemaining: () => void;
  handleSleepTimerExpiry: () => void;
  toggleSleepTimer: () => void;
  toggleSmartDJ: () => void;
  setSmartDJEnabled: (enabled: boolean) => void;
  setSmartDJMode: (mode: string) => void;
  toggleRadio: () => void;
  startRadio: (source: { type: "song" | "artist" | "album" | "movie" | "playlist" | "genre" | "mood"; id: string; name?: string }) => Promise<void>;
  setRadioEnabled: (enabled: boolean) => void;
  setRadioSource: (source: RadioSource | null) => void;
  toggleMoodRadio: () => void;
  setMoodRadioEnabled: (enabled: boolean) => void;
  setCurrentMood: (mood: string | null) => void;
  changeVideoQuality: (quality: string) => void;
  setVideoSources: (sources: SongVideoSource[]) => void;
  setSelectedVideoQuality: (quality: string) => void;
  getEffectiveVideoUrl: () => string;
  reset: () => void;
  setFullScreenMode: (mode: string) => void;
  setCrossfadeEnabled: (enabled: boolean) => void;
  setCrossfadeDuration: (duration: number) => void;
  setGaplessPlayback: (enabled: boolean) => void;
  setIsCrossfading: (isCrossfading: boolean) => void;
  setIsPlaybackSettingsOpen: (open: boolean) => void;
  resetPlaybackSettings: () => void;
  setIsTheaterMode: (enabled: boolean) => void;
  setAppearanceMode: (mode: PlayerAppearanceMode) => void;
  setVisualizerStyle: (style: VisualizerStyle) => void;
  openSonicCanvas: () => void;
  closeSonicCanvas: () => void;
  toggleSonicCanvas: () => void;
  setSonicCanvasMode: (mode: SonicCanvasMode) => void;
  openAudioLab: () => void;
  closeAudioLab: () => void;
  toggleAudioLab: () => void;
  setIsAudioLabOpen: (open: boolean) => void;
  setAutoplayEnabled: (enabled: boolean) => void;
  toggleAutoplay: () => void;
  setPlaybackContext: (context: PlaybackContext | null) => void;
  generateContinuationQueue: () => void;
  clearRecentlyPlayed: () => void;
  setActiveDeviceSessionId: (sessionId: string | null) => void;
  toggleTuneXFlow: () => void;
  setTuneXFlowEnabled: (enabled: boolean) => void;
  setTuneXFlowSource: (source: RadioSource | null) => void;
  startTuneXFlow: (song: Song, options?: { userId?: string; startPlayback?: boolean }) => Promise<void>;
  addTuneXFlowRecommendations: (songs: SongWithExplanation[]) => void;
  clearTuneXFlowRecommendations: () => void;
  setPersonalizedRecommendationsEnabled: (enabled: boolean) => void;
  addToListeningSessionHistory: (song: Song, duration: number) => void;
  clearListeningSessionHistory: () => void;
  setIsMiniPlayer: (isMini: boolean) => void;
  toggleMiniPlayer: () => void;
  setIsKeyboardShortcutsOpen: (open: boolean) => void;
  openSongCredits: (song?: Song | null) => void;
  closeSongCredits: () => void;
}

export type PlayerStore = PlayerState & PlayerActions;

const DEFAULT_PLAYER_VOLUME = 100;

const initialState: PlayerState = {
  songs: [],
  queueEntries: [],
  recentlyPlayed: [],
  currentSong: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  isDownloading: false,
  isShuffle: false,
  repeatMode: "off",
  autoplayEnabled: true,
  autoplayLoading: false,
  showLyrics: false,
  isTheaterMode: false,
  playerMode: "audio",
  previousPlayerMode: "audio",
  activeFullscreenMode: "audio",
  lastFullscreenMode: "audio",
  playbackSpeed: 1,
  eqPreset: "flat",
  isFullScreen: false,
  volume: DEFAULT_PLAYER_VOLUME,
  isMuted: false,
  crossfadeEnabled: false,
  crossfadeDuration: 5,
  gaplessPlayback: true,
  isCrossfading: false,
  isPlaybackSettingsOpen: false,
  fullScreenMode: "audio",
  sleepTimerEnabled: false,
  sleepTimerMode: "off",
  sleepTimerDuration: null,
  sleepTimerStartedAt: null,
  sleepTimerEndsAt: null,
  sleepTimerRemaining: null,
  smartDJEnabled: false,
  currentSmartDJMode: "more_like_this",
  radioEnabled: false,
  radioSource: null,
  moodRadioEnabled: false,
  currentMood: null,
  videoSources: [],
  selectedVideoQuality: "auto",
  audioElement: null,
  activeLyricsLine: -1,
  appearanceMode: "dynamic",
  visualizerStyle: "bars",
  isSonicCanvasOpen: false,
  sonicCanvasMode: "neon-pulse",
  isAudioLabOpen: false,
  playbackContext: null,
  activeDeviceSessionId: null,
  tuneXFlowEnabled: false,
  tuneXFlowSource: null,
  tuneXFlowRecommendations: [],
  tuneXFlowLoading: false,
  personalizedRecommendationsEnabled: true,
  listeningSessionHistory: [],
  isMiniPlayer: false,
  isKeyboardShortcutsOpen: false,
  isSongCreditsOpen: false,
  selectedCreditsSong: null,
};

function getSongIndex(state: PlayerState, songId: string): number {
  return state.songs.findIndex((s) => String(s.id) === String(songId));
}

function createQueueEntry(
  song: Song,
  options?: { isManual?: boolean; explanation?: RecommendationExplanation }
): QueueEntry {
  return {
    id: `${song.id}-${crypto.randomUUID().slice(0, 8)}`,
    songId: String(song.id),
    song,
    isManual: options?.isManual ?? false,
    explanation: options?.explanation ?? (song as SongWithExplanation).explanation,
  };
}

function buildQueueEntries(
  songs: Song[],
  options?: { isManual?: boolean }
): QueueEntry[] {
  return songs.map((s) =>
    createQueueEntry(s, {
      isManual: options?.isManual ?? false,
      explanation: (s as SongWithExplanation).explanation,
    })
  );
}

const AUTOPILOT_RETRY_LIMIT = 3;

const autoplayRetryCounts = new Map<string, number>();

export const usePlayerStore = create<PlayerStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        setSongs: (songs) => {
          const state = get();
          const nextSongs = typeof songs === "function" ? songs(state.songs) : songs;
          const existingMap = new Map<string, QueueEntry>();
          for (const entry of state.queueEntries) {
            if (!existingMap.has(entry.songId)) {
              existingMap.set(entry.songId, entry);
            }
          }
          const nextEntries = nextSongs.map((s) => {
            const existing = existingMap.get(String(s.id));
            if (existing) {
              return { ...existing, song: s };
            }
            return createQueueEntry(s);
          });
          set({
            songs: nextSongs,
            queueEntries: nextEntries,
          });
        },

        setCurrentSong: (currentSong) =>
          set((state) => ({
            currentSong,
            videoSources:
              currentSong &&
              state.videoSources.every((v) => String(v.song_id) === String(currentSong.id))
                ? state.videoSources
                : [],
          })),

        playSong: (song, options = {}) => {
          const state = get();
          const existingIndex = getSongIndex(state, song.id);
          const isSameSong = state.currentSong && String(state.currentSong.id) === String(song.id);

          let newSongs: Song[];
          let newEntries: QueueEntry[];

          if (existingIndex >= 0) {
            newSongs = [...state.songs];
            newEntries = [...state.queueEntries];
            newSongs.splice(existingIndex, 1);
            const existingEntryIdx = newEntries.findIndex(
              (e) => String(e.songId) === String(song.id)
            );
            if (existingEntryIdx >= 0) {
              newEntries.splice(existingEntryIdx, 1);
            }
            newSongs.unshift(song);
            newEntries.unshift(createQueueEntry(song));
          } else {
            newSongs = [song, ...state.songs];
            newEntries = [createQueueEntry(song), ...state.queueEntries];
          }

          const prevRecentlyPlayed = state.recentlyPlayed.filter(
            (s) => String(s.id) !== String(song.id)
          );

          const matchingSources = state.videoSources.filter(
            (v) => String(v.song_id) === String(song.id)
          );
          const resolvedVideo = resolveSongVideoInfo(
            song as Partial<Song> & Record<string, unknown>,
            matchingSources,
            state.selectedVideoQuality
          );

          const nextFullscreenMode: ActiveFullscreenMode = options.startInVideoMode
            ? "video"
            : options.openFullScreen
              ? state.isFullScreen
                ? state.activeFullscreenMode
                : "audio"
              : state.activeFullscreenMode;

          const nextPlayerMode: PlayerMode = options.startInVideoMode
            ? resolvedVideo.hasVideo && !resolvedVideo.isYouTube
              ? "video"
              : "audio"
            : nextFullscreenMode === "video" && resolvedVideo.hasVideo && !resolvedVideo.isYouTube
              ? "video"
              : "audio";

          set({
            songs: newSongs,
            queueEntries: newEntries,
            currentSong: song,
            recentlyPlayed: [song, ...prevRecentlyPlayed].slice(0, 50),
            isPlaying: true,
            currentTime: isSameSong ? state.currentTime : 0,
            videoSources: matchingSources,
            playerMode: nextPlayerMode,
            playbackContext: options.context ?? state.playbackContext,
            ...(options.openFullScreen || options.startInVideoMode
              ? {
                  previousPlayerMode: state.isFullScreen ? state.previousPlayerMode : state.playerMode,
                  isFullScreen: options.openFullScreen ?? true,
                  activeFullscreenMode: nextFullscreenMode,
                  lastFullscreenMode: nextFullscreenMode,
                }
              : {}),
          });
        },

        playCollection: (songs, startIndex = 0, context) => {
          const state = get();
          const safeSongs = Array.isArray(songs) ? songs.filter(Boolean) : [];
          if (!safeSongs.length) return;

          const safeIndex = Math.max(
            0,
            Math.min(startIndex, safeSongs.length - 1)
          );
          const song = safeSongs[safeIndex];

          const deduped: Song[] = [];
          const seen = new Set<string>();
          for (const s of safeSongs) {
            const key = String(s.id);
            if (!seen.has(key)) {
              seen.add(key);
              deduped.push(s);
            }
          }

          console.debug("[PlayerStore] playCollection:", {
            totalSongs: deduped.length,
            startIndex: safeIndex,
            currentSong: song.title,
          });

          const entries = buildQueueEntries(deduped);
          const matchingSources = state.videoSources.filter(
            (v) => String(v.song_id) === String(song.id)
          );
          const resolvedVideo = resolveSongVideoInfo(
            song as Partial<Song> & Record<string, unknown>,
            matchingSources,
            state.selectedVideoQuality
          );
          const nextPlayerMode: PlayerMode =
            state.isFullScreen &&
            state.activeFullscreenMode === "video" &&
            resolvedVideo.hasVideo &&
            !resolvedVideo.isYouTube
              ? "video"
              : "audio";

          const prevRecentlyPlayed = state.recentlyPlayed.filter(
            (s) => String(s.id) !== String(song.id)
          );
          const shouldRecordOutgoing =
            state.currentSong &&
            String(state.currentSong.id) !== String(song.id) &&
            state.currentTime >= 2;

          set({
            songs: deduped,
            queueEntries: entries,
            currentSong: song,
            recentlyPlayed: [song, ...prevRecentlyPlayed].slice(0, 50),
            listeningSessionHistory: shouldRecordOutgoing && state.currentSong
              ? [
                  {
                    songId: String(state.currentSong.id),
                    song: state.currentSong,
                    playedAt: Date.now(),
                    duration: Math.round(state.currentTime),
                  },
                  ...state.listeningSessionHistory.slice(0, 99),
                ]
              : state.listeningSessionHistory,
            isPlaying: true,
            currentTime: 0,
            videoSources: matchingSources,
            playerMode: nextPlayerMode,
            playbackContext: context ?? null,
          });
        },

        togglePlay: () => {
          const { isPlaying, currentSong } = get();
          if (!currentSong) return;
          set({ isPlaying: !isPlaying });
        },

        setIsPlaying: (isPlaying) => set({ isPlaying }),

        playNext: () => {
          const state = get();
          if (!state.songs.length || !state.currentSong) return;

          const currentIndex = state.songs.findIndex(
            (s) => String(s.id) === String(state.currentSong!.id)
          );

          if (state.repeatMode === "one") {
            set({ currentTime: 0, autoplayLoading: false });
            return;
          }

          const currentSong = state.currentSong;

          const transitionToSong = (nextSong: Song) => {
            const prevRecentlyPlayed = state.recentlyPlayed.filter(
              (s) => String(s.id) !== String(nextSong.id) && String(s.id) !== String(currentSong.id)
            );
            const matchingSources = state.videoSources.filter(
              (v) => String(v.song_id) === String(nextSong.id)
            );
            const resolvedVideo = resolveSongVideoInfo(
              nextSong as Partial<Song> & Record<string, unknown>,
              matchingSources,
              state.selectedVideoQuality
            );
            const nextPlayerMode: PlayerMode =
              state.isFullScreen &&
              state.activeFullscreenMode === "video" &&
              resolvedVideo.hasVideo &&
              !resolvedVideo.isYouTube
                ? "video"
                : "audio";
            set((s) => ({
              currentSong: nextSong,
              currentTime: 0,
              videoSources: matchingSources,
              playerMode: nextPlayerMode,
              recentlyPlayed: [nextSong, currentSong, ...prevRecentlyPlayed].slice(0, 50),
              listeningSessionHistory: [
                { songId: String(currentSong.id), song: currentSong, playedAt: Date.now(), duration: Math.round(state.currentTime) },
                ...s.listeningSessionHistory.slice(0, 99),
              ],
            }));
          };

          if (state.isShuffle) {
            const available = state.songs.filter(
              (s) => String(s.id) !== String(currentSong.id)
            );
            if (available.length) {
              const randomIndex = Math.floor(Math.random() * available.length);
              transitionToSong(available[randomIndex]);
            }
            return;
          }

          const nextIndex = currentIndex + 1;
          if (nextIndex < state.songs.length) {
            transitionToSong(state.songs[nextIndex]);
          } else if (state.repeatMode === "all") {
            transitionToSong(state.songs[0]);
          } else if (state.autoplayEnabled) {
            const store = get();
            if (!store.autoplayLoading) {
              if (store.tuneXFlowEnabled && store.currentSong) {
                store.startTuneXFlow(store.currentSong, { startPlayback: false });
              } else {
                store.generateContinuationQueue();
              }
            }
          } else {
            set((s) => ({
              isPlaying: false,
              currentTime: 0,
              autoplayLoading: false,
              listeningSessionHistory: [
                { songId: String(currentSong.id), song: currentSong, playedAt: Date.now(), duration: Math.round(state.currentTime) },
                ...s.listeningSessionHistory.slice(0, 99),
              ],
            }));
          }
        },

        playPrevious: () => {
          const state = get();
          if (!state.songs.length || !state.currentSong) return;

          const currentSong = state.currentSong;

          const transitionPrev = (prevSong: Song) => {
            const prevRecentlyPlayed = state.recentlyPlayed.filter(
              (s) => String(s.id) !== String(prevSong.id) && String(s.id) !== String(currentSong.id)
            );
            const matchingSources = state.videoSources.filter(
              (v) => String(v.song_id) === String(prevSong.id)
            );
            const resolvedVideo = resolveSongVideoInfo(
              prevSong as Partial<Song> & Record<string, unknown>,
              matchingSources,
              state.selectedVideoQuality
            );
            const nextPlayerMode: PlayerMode =
              state.isFullScreen &&
              state.activeFullscreenMode === "video" &&
              resolvedVideo.hasVideo &&
              !resolvedVideo.isYouTube
                ? "video"
                : "audio";
            set((s) => ({
              currentSong: prevSong,
              currentTime: 0,
              videoSources: matchingSources,
              playerMode: nextPlayerMode,
              recentlyPlayed: [prevSong, currentSong, ...prevRecentlyPlayed].slice(0, 50),
              listeningSessionHistory:
                state.currentTime >= 2
                  ? [
                      { songId: String(currentSong.id), song: currentSong, playedAt: Date.now(), duration: Math.round(state.currentTime) },
                      ...s.listeningSessionHistory.slice(0, 99),
                    ]
                  : s.listeningSessionHistory,
            }));
          };

          if (state.isShuffle) {
            const available = state.songs.filter(
              (s) => String(s.id) !== String(state.currentSong!.id)
            );
            if (available.length) {
              const randomIndex = Math.floor(Math.random() * available.length);
              transitionPrev(available[randomIndex]);
            }
            return;
          }

          const currentIndex = state.songs.findIndex(
            (s) => String(s.id) === String(state.currentSong!.id)
          );
          const prevIndex = currentIndex - 1;
          if (prevIndex >= 0) {
            transitionPrev(state.songs[prevIndex]);
          } else if (state.songs.length > 0) {
            transitionPrev(state.songs[state.songs.length - 1]);
          }
        },

        setIsDownloading: (isDownloading) => set({ isDownloading }),

        toggleShuffle: () => set((state) => ({ isShuffle: !state.isShuffle })),

        cycleRepeatMode: () =>
          set((state) => {
            const modes: RepeatMode[] = ["off", "all", "one"];
            const currentIndex = modes.indexOf(state.repeatMode);
            const nextIndex = (currentIndex + 1) % modes.length;
            return { repeatMode: modes[nextIndex] };
          }),

        removeFromQueue: (idOrEntryId) =>
          set((state) => {
            const entry = state.queueEntries.find(
              (e) => e.id === idOrEntryId || String(e.songId) === String(idOrEntryId)
            );
            const targetSongId = entry ? entry.songId : idOrEntryId;

            const isCurrent =
              state.currentSong && String(state.currentSong.id) === String(targetSongId);

            if (isCurrent) {
              return {};
            }

            const newSongs = state.songs.filter(
              (s) => String(s.id) !== String(targetSongId)
            );
            const newEntries = state.queueEntries.filter(
              (e) => e.id !== idOrEntryId && String(e.songId) !== String(targetSongId)
            );

            return { songs: newSongs, queueEntries: newEntries };
          }),

        clearQueue: () =>
          set({
            songs: [],
            queueEntries: [],
            currentSong: null,
            isPlaying: false,
            currentTime: 0,
            duration: 0,
            autoplayLoading: false,
            playbackContext: null,
          }),

        moveInQueue: (fromIndex, toIndex) =>
          set((state) => {
            if (fromIndex < 0 || toIndex < 0) return state;
            if (fromIndex >= state.queueEntries.length) return state;

            const newEntries = [...state.queueEntries];
            const [moved] = newEntries.splice(fromIndex, 1);
            newEntries.splice(toIndex, 0, moved);

            const newSongs = newEntries.map((e) => e.song);

            if (
              state.currentSong &&
              newSongs.find((s) => String(s.id) === String(state.currentSong!.id)) ===
                undefined
            ) {
              return { queueEntries: newEntries };
            }

            return { songs: newSongs, queueEntries: newEntries };
          }),

        reorderQueue: (fromIndex, toIndex) =>
          get().moveInQueue(fromIndex, toIndex),

        shuffleQueue: () =>
          set((state) => {
            const currentSong = state.currentSong;
            const currentEntry = state.queueEntries.find(
              (e) =>
                currentSong && String(e.songId) === String(currentSong.id)
            );
            const otherEntries = state.queueEntries.filter(
              (e) => !currentEntry || e.id !== currentEntry.id
            );
            for (let i = otherEntries.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [otherEntries[i], otherEntries[j]] = [otherEntries[j], otherEntries[i]];
            }
            const newEntries = currentEntry
              ? [currentEntry, ...otherEntries]
              : otherEntries;
            const newSongs = newEntries.map((e) => e.song);

            const newSongsWithCurrent =
              currentSong &&
              !newSongs.find((s) => String(s.id) === String(currentSong.id))
                ? [currentSong, ...newSongs]
                : newSongs;

            return {
              songs: newSongsWithCurrent,
              queueEntries: newEntries,
              isShuffle: true,
            };
          }),

        toggleLyrics: () => set((state) => ({ showLyrics: !state.showLyrics })),

        setShowLyrics: (showLyrics) => set({ showLyrics }),

        toggleTheaterMode: () => set((state) => ({ isTheaterMode: !state.isTheaterMode })),

        setPlayerMode: (playerMode) => set({ playerMode }),

        setActiveFullscreenMode: (activeFullscreenMode) =>
          set({ activeFullscreenMode, lastFullscreenMode: activeFullscreenMode }),

        setPlaybackSpeed: (playbackSpeed) => {
          set({ playbackSpeed });
          if (typeof window !== "undefined") {
            import("@/lib/audioEngine").then(({ setPlaybackRate }) => {
              setPlaybackRate(playbackSpeed);
            }).catch(() => {});
          }
        },

        setEqPreset: (eqPreset) => set({ eqPreset }),

        openFullScreen: () =>
          set((state) => {
            const rememberedMode = state.lastFullscreenMode || state.activeFullscreenMode || "audio";
            const resolvedVideo = state.currentSong
              ? resolveSongVideoInfo(
                  state.currentSong as Partial<Song> & Record<string, unknown>,
                  state.videoSources,
                  state.selectedVideoQuality
                )
              : null;
            const canResumeVideo =
              rememberedMode === "video" &&
              Boolean(resolvedVideo?.hasVideo && !resolvedVideo.isYouTube);

            return {
              isFullScreen: true,
              previousPlayerMode: state.isFullScreen ? state.previousPlayerMode : state.playerMode,
              activeFullscreenMode: rememberedMode,
              playerMode: canResumeVideo ? "video" : "audio",
            };
          }),

        closeFullScreen: () =>
          set((state) => ({
            isFullScreen: false,
            lastFullscreenMode: state.activeFullscreenMode,
            playerMode: "audio",
          })),

        openSonicCanvas: () => set({ isSonicCanvasOpen: true }),

        closeSonicCanvas: () => set({ isSonicCanvasOpen: false }),

        toggleSonicCanvas: () => set((state) => ({ isSonicCanvasOpen: !state.isSonicCanvasOpen })),

        setSonicCanvasMode: (sonicCanvasMode) => set({ sonicCanvasMode }),

        openAudioLab: () => set({ isAudioLabOpen: true }),

        closeAudioLab: () => set({ isAudioLabOpen: false }),

        toggleAudioLab: () => set((state) => ({ isAudioLabOpen: !state.isAudioLabOpen })),

        setIsAudioLabOpen: (isAudioLabOpen) => set({ isAudioLabOpen }),

        /*
         * The store is the single source of truth for volume. The audio
         * engine is driven from a subscription in MusicPlayer so every
         * component (mini player, fullscreen player, keyboard shortcuts)
         * writes to exactly one place.
         */
        setVolume: (volume) => {
          const safe = Math.max(0, Math.min(100, Math.round(Number.isFinite(volume) ? volume : 0)));
          set({
            volume: safe,
            isMuted: safe <= 0,
          });
        },

        toggleMute: () =>
          set((state) => {
            const currentlyMuted = state.isMuted || state.volume <= 0;

            if (currentlyMuted) {
              /*
               * Restore the last non-zero volume the user actually heard.
               */
              const restored = state.volume > 0 ? state.volume : DEFAULT_PLAYER_VOLUME;
              return { volume: restored, isMuted: false };
            }

            return { isMuted: true };
          }),

        setIsMuted: (isMuted) =>
          set((state) => {
            const muted = Boolean(isMuted);

            if (muted) {
              return { isMuted: true };
            }

            /*
             * Unmuting below zero must restore an audible level.
             */
            const restored = state.volume > 0 ? state.volume : DEFAULT_PLAYER_VOLUME;
            return { volume: restored, isMuted: false };
          }),

        setIsShuffle: (isShuffle) => set({ isShuffle }),

        setRepeatMode: (repeatMode) => set({ repeatMode }),

        setCurrentTime: (currentTime) => set({ currentTime }),

        setDuration: (duration) => set({ duration }),

        setAudioElement: (audioElement) => set({ audioElement }),

        setActiveLyricsLine: (activeLyricsLine) => set({ activeLyricsLine }),

        addToQueue: (song, options = {}) =>
          set((state) => {
            const existingEntry = state.queueEntries.find(
              (e) => String(e.songId) === String(song.id)
            );
            if (existingEntry) {
              return {};
            }

            const existingSong = state.songs.find(
              (s) => String(s.id) === String(song.id)
            );
            if (existingSong) {
              return {};
            }

            const newEntry = createQueueEntry(song, {
              isManual: options.isManual ?? true,
              explanation: options.explanation,
            });
            return {
              songs: [...state.songs, song],
              queueEntries: [...state.queueEntries, newEntry],
            };
          }),

        addToQueueNext: (song, options = {}) =>
          set((state) => {
            if (state.currentSong && String(state.currentSong.id) === String(song.id)) {
              return {};
            }

            const currentSongId = state.currentSong ? String(state.currentSong.id) : null;
            const remainingSongs = state.songs.filter((s) => String(s.id) !== String(song.id));
            const currentIdx = currentSongId
              ? remainingSongs.findIndex((s) => String(s.id) === currentSongId)
              : -1;
            const insertIdx = currentIdx >= 0 ? currentIdx + 1 : 0;
            remainingSongs.splice(insertIdx, 0, song);

            const existingEntry = state.queueEntries.find((e) => String(e.songId) === String(song.id));
            const entryToInsert = existingEntry
              ? { ...existingEntry, song, isManual: true }
              : createQueueEntry(song, { isManual: options.isManual ?? true, explanation: options.explanation });

            const remainingEntries = state.queueEntries.filter((e) => String(e.songId) !== String(song.id));
            const currentEntryIdx = currentSongId
              ? remainingEntries.findIndex((e) => String(e.songId) === currentSongId)
              : -1;
            const entryInsertIdx = currentEntryIdx >= 0 ? currentEntryIdx + 1 : 0;
            remainingEntries.splice(entryInsertIdx, 0, entryToInsert);

            return { songs: remainingSongs, queueEntries: remainingEntries };
          }),

        startSleepTimer: (minutes, mode) => {
          const now = Date.now();
          const endsAt = mode === "end_of_track" ? null : now + minutes * 60 * 1000;
          set({
            sleepTimerEnabled: true,
            sleepTimerMode: mode,
            sleepTimerDuration: mode === "end_of_track" ? null : minutes,
            sleepTimerStartedAt: now,
            sleepTimerEndsAt: endsAt,
            sleepTimerRemaining: mode === "end_of_track" ? null : minutes * 60,
          });
        },

        cancelSleepTimer: () =>
          set({
            sleepTimerEnabled: false,
            sleepTimerMode: "off",
            sleepTimerDuration: null,
            sleepTimerStartedAt: null,
            sleepTimerEndsAt: null,
            sleepTimerRemaining: null,
          }),

        updateSleepTimerRemaining: () => {
          const state = get();
          if (!state.sleepTimerEnabled || state.sleepTimerMode !== "minutes" || !state.sleepTimerEndsAt) {
            return;
          }
          const remaining = Math.max(0, Math.round((state.sleepTimerEndsAt - Date.now()) / 1000));
          set({ sleepTimerRemaining: remaining });
        },

        handleSleepTimerExpiry: () => {
          const state = get();
          if (state.sleepTimerMode === "end_of_track") {
            set({ isPlaying: false, currentTime: 0, sleepTimerEnabled: false, sleepTimerMode: "off" });
          } else {
            set({ isPlaying: false, currentTime: 0, sleepTimerEnabled: false, sleepTimerMode: "off" });
          }
        },

        toggleSleepTimer: () =>
          set((state) => {
            if (state.sleepTimerEnabled) {
              return {
                sleepTimerEnabled: false,
                sleepTimerMode: "off",
                sleepTimerDuration: null,
                sleepTimerStartedAt: null,
                sleepTimerEndsAt: null,
                sleepTimerRemaining: null,
              };
            }
            return {
              sleepTimerEnabled: true,
              sleepTimerMode: "minutes",
              sleepTimerDuration: 30,
              sleepTimerStartedAt: Date.now(),
              sleepTimerEndsAt: Date.now() + 30 * 60 * 1000,
              sleepTimerRemaining: 30 * 60,
            };
          }),

        toggleSmartDJ: () => set((state) => ({ smartDJEnabled: !state.smartDJEnabled })),

        setSmartDJEnabled: (smartDJEnabled) => set({ smartDJEnabled }),

        setSmartDJMode: (currentSmartDJMode) => set({ currentSmartDJMode }),

        toggleRadio: () => set((state) => ({ radioEnabled: !state.radioEnabled })),

        startRadio: async (source) => {
          try {
            const res = await fetch("/api/player/radio", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sourceType: source.type,
                sourceId: source.id,
                limit: 25,
              }),
            });
            const json = await res.json();
            const songs = json?.data?.songs || json?.songs;
            if (Array.isArray(songs) && songs.length > 0) {
              const radioSongs = songs as Song[];
              const firstSong = radioSongs[0];
              get().setSongs(radioSongs);
              get().setCurrentSong(firstSong);
              get().setIsPlaying(true);
              set({
                radioEnabled: true,
                radioSource: { type: (source.type === "genre" || source.type === "mood" ? "song" : source.type) as RadioSource["type"], id: source.id },
                playbackContext: {
                  type: source.type === "artist" ? "artist" : source.type === "album" ? "album" : source.type === "playlist" ? "playlist" : "collection",
                  id: source.id,
                  ref: source.name ? `${source.name} Radio` : "TuneX Smart Radio",
                },
              });
            }
          } catch (err) {
            console.error("Failed to start radio:", err);
          }
        },

        setRadioEnabled: (radioEnabled) => set({ radioEnabled }),

        setRadioSource: (radioSource) => set({ radioSource }),

        toggleMoodRadio: () => set((state) => ({ moodRadioEnabled: !state.moodRadioEnabled })),

        setMoodRadioEnabled: (moodRadioEnabled) => set({ moodRadioEnabled }),

        setCurrentMood: (currentMood) => set({ currentMood }),

        changeVideoQuality: (selectedVideoQuality) => set({ selectedVideoQuality }),

        setVideoSources: (videoSources) => set({ videoSources }),

        setSelectedVideoQuality: (selectedVideoQuality) => set({ selectedVideoQuality }),

        getEffectiveVideoUrl: () => {
          const state = get();
          return resolveSongVideoInfo(
            state.currentSong as (Partial<Song> & Record<string, unknown>) | null,
            state.videoSources,
            state.selectedVideoQuality
          ).videoUrl;
        },

        reset: () => {
          const { audioElement } = get();
          if (audioElement) {
            try {
              audioElement.pause();
              audioElement.currentTime = 0;
              audioElement.src = "";
            } catch (e) {
              console.warn("[PlayerStore] Error pausing audio element on reset:", e);
            }
          }
          if (typeof window !== "undefined") {
            try {
              localStorage.removeItem("player-storage");
            } catch (e) {
              console.warn("[PlayerStore] Error clearing player-storage from localStorage:", e);
            }
          }
          set({
            ...initialState,
            isPlaying: false,
            currentSong: null,
            songs: [],
            queueEntries: [],
            recentlyPlayed: [],
            listeningSessionHistory: [],
            audioElement: null,
          });
        },

        setFullScreenMode: (fullScreenMode) => set({ fullScreenMode }),

        setCrossfadeEnabled: (crossfadeEnabled) => set({ crossfadeEnabled }),

        setCrossfadeDuration: (crossfadeDuration) => set({ crossfadeDuration }),

        setGaplessPlayback: (gaplessPlayback) => set({ gaplessPlayback }),

        setIsCrossfading: (isCrossfading) => set({ isCrossfading }),

        setIsPlaybackSettingsOpen: (isPlaybackSettingsOpen) => set({ isPlaybackSettingsOpen }),

        resetPlaybackSettings: () =>
          set({
            crossfadeEnabled: false,
            crossfadeDuration: 5,
            gaplessPlayback: true,
            isCrossfading: false,
          }),

        setIsTheaterMode: (isTheaterMode) => set({ isTheaterMode }),

        setAppearanceMode: (appearanceMode) => set({ appearanceMode }),

        setVisualizerStyle: (visualizerStyle) => set({ visualizerStyle }),

        toggleAutoplay: () => set((state) => ({ autoplayEnabled: !state.autoplayEnabled })),

        setAutoplayEnabled: (autoplayEnabled) => set({ autoplayEnabled }),

        setPlaybackContext: (context) => set({ playbackContext: context }),

        generateContinuationQueue: async () => {
          const state = get();

          if (state.autoplayLoading) return;
          if (!state.currentSong) return;

          const currentId = String(state.currentSong.id);
          const retryCount = autoplayRetryCounts.get(currentId) || 0;
          if (retryCount >= AUTOPILOT_RETRY_LIMIT) {
            set({ autoplayLoading: false });
            return;
          }

          autoplayRetryCounts.set(currentId, retryCount + 1);

          set({ autoplayLoading: true });

          try {
            const params = new URLSearchParams();
            if (state.currentSong.genre) params.set("genre", state.currentSong.genre);
            if (state.currentSong.artist) params.set("artist", state.currentSong.artist);
            if (state.currentSong.album) params.set("album", state.currentSong.album);
            params.set("exclude", state.songs.map((s) => String(s.id)).join(","));
            params.set("limit", "20");

            const response = await fetch(`/api/player/continue?${params.toString()}`);

            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            const recommendations: Song[] = (data.songs ?? [])
              .filter((s: Song) => s && s.audio && s.id)
              .map((s: Song) => ({ ...s }));

            if (recommendations.length === 0) {
              set({ autoplayLoading: false });
              return;
            }

            const newSongs = [...state.songs, ...recommendations];
            const newEntries = [
              ...state.queueEntries,
              ...buildQueueEntries(recommendations),
            ];

            set({
              songs: newSongs,
              queueEntries: newEntries,
              autoplayLoading: false,
            });

            if (state.songs.length === 1 && state.currentSong) {
              const nextSong = newSongs[1];
              if (nextSong) {
                const prevRecentlyPlayed = state.recentlyPlayed.filter(
                  (s) => String(s.id) !== String(nextSong.id)
                );
                set((s) => ({
                  currentSong: nextSong,
                  currentTime: 0,
                  recentlyPlayed: [
                    s.currentSong,
                    ...prevRecentlyPlayed,
                  ].slice(0, 50) as Song[],
                }));
              }
            }
          } catch (error) {
            console.error("[PlayerStore] generateContinuationQueue error:", error);
            set({ autoplayLoading: false });
          }
        },

        clearRecentlyPlayed: () => set({ recentlyPlayed: [] }),

        setActiveDeviceSessionId: (sessionId) => set({ activeDeviceSessionId: sessionId }),

        toggleTuneXFlow: () => set((state) => ({ tuneXFlowEnabled: !state.tuneXFlowEnabled })),

        setTuneXFlowEnabled: (tuneXFlowEnabled) => set({ tuneXFlowEnabled }),

        setTuneXFlowSource: (tuneXFlowSource) => set({ tuneXFlowSource }),

        startTuneXFlow: async (song, options = {}) => {
          const state = get();
          const { userId, startPlayback } = options;

          if (startPlayback || !state.currentSong) {
            get().playSong(song);
          }

          set({
            tuneXFlowEnabled: true,
            tuneXFlowSource: { type: "song", id: String(song.id) },
            tuneXFlowLoading: true,
          });

          try {
            const currentStore = get();
            const excludeIds = currentStore.songs.map((s) => String(s.id));
            if (!excludeIds.includes(String(song.id))) {
              excludeIds.push(String(song.id));
            }

            const response = await fetch("/api/player/tunex-flow", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sourceType: "song",
                sourceId: String(song.id),
                currentSongId: currentStore.currentSong ? String(currentStore.currentSong.id) : String(song.id),
                excludeIds,
                limit: 20,
                userId,
                enablePersonalization: currentStore.personalizedRecommendationsEnabled,
              }),
            });

            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            const rawRecommendations: SongWithExplanation[] = data.data?.songs ?? [];

            const latestState = get();
            const existingIds = new Set(latestState.songs.map((s) => String(s.id)));
            if (latestState.currentSong) {
              existingIds.add(String(latestState.currentSong.id));
            }

            const newRecommendations: SongWithExplanation[] = rawRecommendations
              .filter((s) => s && s.id && (s.audio || s.audio_url) && !existingIds.has(String(s.id)))
              .map((s) => ({
                ...s,
                id: String(s.id),
                image: s.cover_url || s.image || "/covers/default.png",
                audio: s.audio_url || s.audio || "",
              }));

            const newEntries = newRecommendations.map((rec) =>
              createQueueEntry(rec, { isManual: false, explanation: rec.explanation })
            );

            set((s) => ({
              tuneXFlowRecommendations: newRecommendations,
              tuneXFlowLoading: false,
              songs: [...s.songs, ...newRecommendations],
              queueEntries: [...s.queueEntries, ...newEntries],
            }));
          } catch (error) {
            console.error("[PlayerStore] startTuneXFlow error:", error);
            set({
              tuneXFlowLoading: false,
            });
          }
        },

        addTuneXFlowRecommendations: (songs) =>
          set((state) => ({
            tuneXFlowRecommendations: [...state.tuneXFlowRecommendations, ...songs],
          })),

        clearTuneXFlowRecommendations: () =>
          set((state) => {
            const currentId = state.currentSong ? String(state.currentSong.id) : null;
            const preservedEntries = state.queueEntries.filter(
              (entry) => entry.isManual || (currentId && String(entry.songId) === currentId)
            );
            const preservedSongs = preservedEntries.map((e) => e.song);
            return {
              songs: preservedSongs,
              queueEntries: preservedEntries,
              tuneXFlowRecommendations: [],
              tuneXFlowEnabled: false,
              tuneXFlowSource: null,
            };
          }),

        setPersonalizedRecommendationsEnabled: (personalizedRecommendationsEnabled) =>
          set({ personalizedRecommendationsEnabled }),

        addToListeningSessionHistory: (song, duration) =>
          set((state) => ({
            listeningSessionHistory: [
              {
                songId: String(song.id),
                song,
                playedAt: Date.now(),
                duration: Math.round(duration),
              },
              ...state.listeningSessionHistory
                .filter(
                  (h) => !(h.songId === String(song.id) && Date.now() - h.playedAt < 5000)
                )
                .slice(0, 99),
            ],
          })),

        clearListeningSessionHistory: () => set({ listeningSessionHistory: [] }),

        setIsMiniPlayer: (isMiniPlayer) => set({ isMiniPlayer }),
        toggleMiniPlayer: () => set((state) => ({ isMiniPlayer: !state.isMiniPlayer })),
        setIsKeyboardShortcutsOpen: (isKeyboardShortcutsOpen) => set({ isKeyboardShortcutsOpen }),
        openSongCredits: (song) =>
          set((state) => ({
            isSongCreditsOpen: true,
            selectedCreditsSong: song || state.currentSong,
          })),
        closeSongCredits: () => set({ isSongCreditsOpen: false, selectedCreditsSong: null }),
      }),
      {
        name: "player-storage",
        partialize: (state) => ({
          songs: state.songs,
          queueEntries: state.queueEntries,
          recentlyPlayed: state.recentlyPlayed,
          currentSong: state.currentSong,
          currentTime: state.currentTime,
          duration: state.duration,
          isShuffle: state.isShuffle,
          repeatMode: state.repeatMode,
          autoplayEnabled: state.autoplayEnabled,
          showLyrics: state.showLyrics,
          isTheaterMode: state.isTheaterMode,
          playerMode: state.playerMode,
          previousPlayerMode: state.previousPlayerMode,
          activeFullscreenMode: state.activeFullscreenMode,
          lastFullscreenMode: state.lastFullscreenMode,
          playbackSpeed: state.playbackSpeed,
          eqPreset: state.eqPreset,
          volume: state.volume,
          isMuted: state.isMuted,
          crossfadeEnabled: state.crossfadeEnabled,
          crossfadeDuration: state.crossfadeDuration,
          gaplessPlayback: state.gaplessPlayback,
          appearanceMode: state.appearanceMode,
          visualizerStyle: state.visualizerStyle,
          sonicCanvasMode: state.sonicCanvasMode,
          personalizedRecommendationsEnabled: state.personalizedRecommendationsEnabled,
          listeningSessionHistory: state.listeningSessionHistory,
          isMiniPlayer: state.isMiniPlayer,
        }),
      }
    ),
    { name: "PlayerStore" }
  )
);
