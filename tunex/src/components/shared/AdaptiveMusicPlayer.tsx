"use client";

import { useMemo } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Volume1,
  Shuffle,
  Repeat,
  Repeat1,
  Maximize2,
  Sparkles,
  Radio,
  Mic2,
  Film,
} from "lucide-react";
import { usePlayerStore, type Song as PlayerSong } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { resolveSongVideoInfo } from "@/lib/video/resolver";
import { seekActiveMedia } from "@/lib/playback/timeline";
import { getGenuineAudioQuality } from "@/lib/audio-quality";
import type { Song as DbSong } from "@/types";
import { formatDuration, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { AudioVisualizer } from "@/components/shared/AudioVisualizer";
import { ConnectDeviceButton } from "@/components/connect/ConnectDeviceButton";
import { ArtworkImage } from "@/components/shared/ArtworkLoadingState";

export interface AdaptiveMusicPlayerProps {
  song?: PlayerSong | DbSong | null;
  mode?: "card" | "widget" | "floating";
  className?: string;
  showVisualizer?: boolean;
  showDevices?: boolean;
}

export function AdaptiveMusicPlayer({
  song: propSong,
  mode = "card",
  className,
  showVisualizer = true,
  showDevices = true,
}: AdaptiveMusicPlayerProps) {
  const storeSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const isShuffle = usePlayerStore((s) => s.isShuffle);

  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((s) => s.cycleRepeatMode);
  const openFullScreen = usePlayerStore((s) => s.openFullScreen);
  const toggleLyrics = usePlayerStore((s) => s.toggleLyrics);
  const videoSources = usePlayerStore((s) => s.videoSources);
  const selectedVideoQuality = usePlayerStore((s) => s.selectedVideoQuality);

  const { playSong, togglePlay } = usePlaybackAccess();

  // Normalized song representation
  const activeSong = useMemo(() => {
    if (propSong) {
      if ("audio" in propSong && "image" in propSong) {
        return propSong as PlayerSong;
      }
      return mapDbSongToPlayer(propSong as Parameters<typeof mapDbSongToPlayer>[0]);
    }
    return storeSong;
  }, [propSong, storeSong]);

  const videoInfo = useMemo(
    () =>
      resolveSongVideoInfo(
        activeSong as (Partial<PlayerSong> & Record<string, unknown>) | null,
        videoSources,
        selectedVideoQuality
      ),
    [activeSong, videoSources, selectedVideoQuality]
  );

  const audioQuality = useMemo(
    () =>
      activeSong
        ? getGenuineAudioQuality(
            activeSong.audio || activeSong.audio_url,
            activeSong as unknown as Record<string, unknown>
          )
        : null,
    [activeSong]
  );

  const isTargetSongPlaying = Boolean(
    activeSong && storeSong?.id === activeSong.id && isPlaying
  );

  const handlePlayToggle = () => {
    if (activeSong && (!storeSong || storeSong.id !== activeSong.id)) {
      void playSong(activeSong);
    } else {
      togglePlay(activeSong);
    }
  };

  const handleSeek = (value: number[]) => {
    const newTime = value[0];
    if (typeof newTime === "number" && activeSong && storeSong?.id === activeSong.id) {
      seekActiveMedia(newTime);
    }
  };

  const handleVolumeChange = (value: number[]) => {
    const newVol = value[0];
    if (typeof newVol === "number") {
      setVolume(newVol);
    }
  };

  if (!activeSong) {
    return (
      <div
        className={cn(
          "flex items-center justify-between rounded-2xl border border-[#263451] bg-[#0D1426]/80 p-4 backdrop-blur-xl",
          className
        )}
      >
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-[#111A32] border border-[#263451] grid place-items-center">
            <Radio className="size-4 text-[#8291AA]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#F8FAFC]">No track currently loaded</p>
            <p className="text-[10px] text-[#8291AA]">Select a soundscape to begin playback</p>
          </div>
        </div>
      </div>
    );
  }

  // WIDGET MODE (Ultra-compact player bar)
  if (mode === "widget") {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-3 rounded-2xl border border-[#263451] bg-[#0D1426]/90 p-2.5 backdrop-blur-2xl shadow-xl hover:border-[#06B6D4]/30 transition-all",
          className
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-10 rounded-xl overflow-hidden shrink-0 border border-[#263451]">
            <ArtworkImage
              src={activeSong.image || activeSong.cover_url}
              alt={activeSong.title}
              className="size-full"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#F8FAFC] truncate">
              {activeSong.title}
            </p>
            <p className="text-[10px] text-[#8291AA] truncate">
              {activeSong.artist}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            size="sm"
            onClick={handlePlayToggle}
            className="size-8 rounded-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white p-0 shadow-[0_0_10px_rgba(6,182,212,0.3)] hover:scale-105 transition"
          >
            {isTargetSongPlaying ? (
              <Pause className="size-3.5 fill-current" />
            ) : (
              <Play className="size-3.5 fill-current ml-0.5" />
            )}
          </Button>
        </div>
      </div>
    );
  }

  // CARD MODE (Rich Showcase player card)
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-[#263451] bg-gradient-to-b from-[#0D1426]/95 via-[#0D1426]/90 to-[#080B16]/95 p-5 backdrop-blur-3xl shadow-[0_20px_50px_rgba(0,0,0,0.7),0_0_25px_rgba(6,182,212,0.12)] transition-all duration-300",
        className
      )}
    >
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-[#06B6D4]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 size-48 rounded-full bg-[#6366F1]/15 blur-3xl" />

      {/* Top bar: Badge & Devices popover */}
      <div className="relative z-10 flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Badge className="bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[#06B6D4] text-[10px] px-2 py-0.5 font-display font-bold tracking-wider uppercase">
            <Sparkles className="size-3 mr-1" />
            Adaptive Player
          </Badge>
          {activeSong.genre && (
            <Badge variant="outline" className="border-[#263451] text-[#8291AA] text-[10px] hidden sm:inline-flex">
              {activeSong.genre}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {showDevices && (
            <ConnectDeviceButton className="size-8 rounded-xl" />
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                disabled={!videoInfo.hasVideo}
                onClick={() => {
                  if (!activeSong || !videoInfo.hasVideo) return;
                  if (!storeSong || storeSong.id !== activeSong.id) {
                    void playSong(activeSong, { openFullScreen: true, startInVideoMode: true });
                  } else {
                    usePlayerStore.getState().setActiveFullscreenMode("video");
                    usePlayerStore
                      .getState()
                      .setPlayerMode(!videoInfo.isYouTube ? "video" : "audio");
                    openFullScreen();
                  }
                }}
                className="size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#111A32] disabled:opacity-40"
                aria-label={videoInfo.hasVideo ? "Open Video Mode" : "No video available"}
              >
                <Film className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{videoInfo.hasVideo ? "Video Mode" : "No video available for this track"}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={openFullScreen}
                className="size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#111A32]"
                aria-label="Open Fullscreen"
              >
                <Maximize2 className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Fullscreen Canvas</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Main Track Presentation */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center gap-5 mb-5">
        <div className="relative size-28 sm:size-32 rounded-2xl overflow-hidden shrink-0 border border-[#263451] shadow-[0_8px_25px_rgba(0,0,0,0.5)] group">
          <ArtworkImage
            src={activeSong.image || activeSong.cover_url}
            alt={activeSong.title}
            className="size-full"
            qualityBadge={audioQuality?.badge}
          />
        </div>

        <div className="flex-1 min-w-0 text-center sm:text-left space-y-1 w-full">
          <p className="font-display text-base sm:text-lg font-bold text-[#F8FAFC] tracking-tight truncate hover:text-[#06B6D4] transition-colors">
            {activeSong.title}
          </p>
          <p className="font-sans text-xs text-[#8291AA] truncate">
            {activeSong.artist}
            {activeSong.album && <span className="opacity-70"> • {activeSong.album}</span>}
          </p>

          {/* Embedded Audio Visualizer */}
          {showVisualizer && (
            <div className="pt-2">
              <AudioVisualizer
                mode="bars"
                barCount={20}
                height={30}
                className="w-full max-w-sm mx-auto sm:mx-0"
              />
            </div>
          )}
        </div>
      </div>

      {/* Scrub Slider */}
      <div className="relative z-10 space-y-1.5 mb-4">
        <Slider
          value={[currentTime]}
          max={duration || 100}
          step={1}
          onValueChange={handleSeek}
          className="cursor-pointer"
        />
        <div className="flex justify-between text-[10px] font-mono text-[#8291AA] px-0.5">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(duration || 0)}</span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-[#263451]/60">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleShuffle}
            className={cn(
              "size-8 p-0 rounded-xl",
              isShuffle
                ? "text-[#06B6D4] bg-[#06B6D4]/10"
                : "text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
            )}
            aria-label="Toggle Shuffle"
          >
            <Shuffle className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={cycleRepeatMode}
            className={cn(
              "size-8 p-0 rounded-xl",
              repeatMode !== "off"
                ? "text-[#06B6D4] bg-[#06B6D4]/10"
                : "text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
            )}
            aria-label="Cycle Repeat"
          >
            {repeatMode === "one" ? (
              <Repeat1 className="size-3.5" />
            ) : (
              <Repeat className="size-3.5" />
            )}
          </Button>
        </div>

        {/* Playback Transport Buttons */}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={playPrevious}
            className="size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
            aria-label="Previous Track"
          >
            <SkipBack className="size-4 fill-current" />
          </Button>

          <Button
            type="button"
            onClick={handlePlayToggle}
            className="size-11 rounded-full bg-gradient-to-r from-[#6366F1] to-[#06B6D4] text-white p-0 shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:scale-105 active:scale-95 transition-all"
            aria-label={isTargetSongPlaying ? "Pause" : "Play"}
          >
            {isTargetSongPlaying ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="size-5 fill-current ml-0.5" />
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={playNext}
            className="size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
            aria-label="Next Track"
          >
            <SkipForward className="size-4 fill-current" />
          </Button>
        </div>

        {/* Volume & Lyrics */}
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleLyrics}
            className="size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#06B6D4] hover:bg-[#111A32]"
            aria-label="Toggle Lyrics"
          >
            <Mic2 className="size-3.5" />
          </Button>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="size-8 p-0 rounded-xl text-[#8291AA] hover:text-[#F8FAFC] hover:bg-[#111A32]"
                aria-label="Volume Control"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="size-3.5 text-rose-400" />
                ) : volume < 50 ? (
                  <Volume1 className="size-3.5" />
                ) : (
                  <Volume2 className="size-3.5" />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-36 p-3 bg-[#0D1426] border-[#263451] rounded-2xl">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="text-[#8291AA] hover:text-[#06B6D4]"
                >
                  {isMuted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
                </button>
                <Slider
                  value={[isMuted ? 0 : volume]}
                  max={100}
                  step={1}
                  onValueChange={handleVolumeChange}
                  className="w-full"
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
}

export default AdaptiveMusicPlayer;
