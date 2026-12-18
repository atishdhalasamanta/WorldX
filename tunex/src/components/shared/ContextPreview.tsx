"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Play, Pause, ListPlus, Check, Rewind, FastForward } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { registerActivePreviewAudio } from "@/lib/playback/timeline";
import { toast } from "sonner";

interface ContextPreviewProps {
  song: {
    id: string;
    title: string;
    artist: string;
    image: string;
    audio: string;
    duration?: number;
  };
  isOpen: boolean;
  onClose: () => void;
}

export function ContextPreview({ song, isOpen, onClose }: ContextPreviewProps) {
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewProgress, setPreviewProgress] = useState(0);
  const [, setPreviewCurrentTime] = useState(0);
  const [isAddedToQueue, setIsAddedToQueue] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevOpenRef = useRef(isOpen);

  const { currentSong, isPlaying } = usePlayerStore();
  const { playSong: requestPlaySong, addToQueue, isSignedIn, requestPlayback } = usePlaybackAccess();

  const isCurrentlyPlaying = !!(currentSong && isPlaying && String(currentSong.id) === String(song.id));

  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (!isOpen && wasOpen) {
      setIsPreviewPlaying(false);
      setPreviewProgress(0);
      setIsAddedToQueue(false);
      registerActivePreviewAudio(null);
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = "";
        previewAudioRef.current = null;
      }
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isSignedIn || !song.audio) return;

    if (isCurrentlyPlaying) {
      queueMicrotask(() => {
        setIsPreviewPlaying(false);
        setPreviewProgress(100);
        setPreviewCurrentTime(0);
      });
      registerActivePreviewAudio(null);
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.src = "";
        previewAudioRef.current = null;
      }
      return;
    }

    const previewAudio = new Audio(song.audio);
    previewAudio.volume = 0.5;
    previewAudio.preload = "metadata";
    previewAudioRef.current = previewAudio;

    previewAudio.addEventListener("ended", () => {
      setIsPreviewPlaying(false);
      setPreviewProgress(100);
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    });

    previewAudio.addEventListener("error", () => {
      console.error("Preview audio error:", previewAudio.error);
      setIsPreviewPlaying(false);
      toast.error("Unable to preview this song");
    });

    return () => {
      registerActivePreviewAudio(null);
      previewAudio.pause();
      previewAudio.src = "";
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, [isOpen, isSignedIn, song.audio, song.id, isCurrentlyPlaying]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handlePreviewPlay = useCallback(async () => {
    if (!isSignedIn) {
      onClose();
      requestPlayback(() => {}, {
        songId: String(song.id),
        songTitle: song.title,
      });
      return;
    }
    if (!previewAudioRef.current) return;

    if (isPreviewPlaying) {
      previewAudioRef.current.pause();
      registerActivePreviewAudio(null);
      setIsPreviewPlaying(false);
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      return;
    }

    try {
      registerActivePreviewAudio(previewAudioRef.current, () => {
        setIsPreviewPlaying(false);
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
          progressIntervalRef.current = null;
        }
      });
      await previewAudioRef.current.play().catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        throw error;
      });
      setIsPreviewPlaying(true);

      progressIntervalRef.current = setInterval(() => {
        if (previewAudioRef.current && previewAudioRef.current.duration) {
          const progress = (previewAudioRef.current.currentTime / 30) * 100;
          setPreviewProgress(Math.min(progress, 100));
        }
      }, 250);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      console.error("Preview play error:", error);
      toast.error("Unable to play preview. Please interact with the page first.");
    }
  }, [isPreviewPlaying, isSignedIn, onClose, requestPlayback, song.id, song.title]);

  const handleSeek = useCallback((seconds: number) => {
    if (!previewAudioRef.current) return;
    previewAudioRef.current.currentTime = Math.max(0, Math.min(30, previewAudioRef.current.currentTime + seconds));
  }, []);

  const handlePlayFullSong = useCallback(() => {
    onClose();
    void requestPlaySong({
      id: song.id,
      title: song.title,
      artist: song.artist,
      image: song.image,
      audio: song.audio,
      duration: song.duration,
    });
  }, [song, requestPlaySong, onClose]);

  const handleAddToQueue = useCallback(() => {
    if (addToQueue({
      id: song.id,
      title: song.title,
      artist: song.artist,
      image: song.image,
      audio: song.audio,
      duration: song.duration,
    })) {
      setIsAddedToQueue(true);
      toast.success(`Added "${song.title}" to queue`);
    }
  }, [song, addToQueue]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 z-50"
        >
          <div className="relative bg-[#0a0508] rounded-2xl border border-violet-500/20 shadow-2xl overflow-hidden">
            {/* Ambient Glow */}
            <div className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-gradient-to-br from-violet-500/20 to-cyan-500/10 blur-2xl" />

            {/* Header */}
            <div className="relative flex items-center justify-between p-3 border-b border-violet-500/20">
              <div className="flex items-center gap-2.5">
                <div className="relative size-10 rounded-lg overflow-hidden bg-[#0f021a] shrink-0">
                  {song.image && (
                    <SafeImage src={song.image} alt={song.title} fill className="object-cover" sizes="40px" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-tx-heading truncate">{song.title}</p>
                  <p className="text-xs text-violet-300/70 truncate">{song.artist}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="grid size-7 place-items-center rounded-full text-violet-300/70 hover:bg-violet-950/30 hover:text-tx-hover transition shrink-0"
                aria-label="Close preview"
              >
                <X className="size-3.5" />
              </button>
            </div>

            {/* Preview Area */}
            <div className="relative p-4 space-y-4">
              {/* Preview Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-violet-300/70">
                  <span>Preview</span>
                  <span>30s</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#0f021a] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500"
                    style={{ width: `${previewProgress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>

              {/* Seek Controls */}
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => handleSeek(-5)}
                  className="grid size-8 place-items-center rounded-full text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30 transition"
                  aria-label="Rewind 5 seconds"
                >
                  <Rewind className="size-4" />
                </button>
                <button
                  onClick={handlePreviewPlay}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 px-6 py-2.5 text-xs font-semibold text-tx-primary transition hover:from-violet-600 hover:to-cyan-600"
                >
                  {isPreviewPlaying ? (
                    <>
                      <Pause className="size-4" />
                      Pause Preview
                    </>
                  ) : (
                    <>
                      <Play className="size-4" />
                      Play Preview
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleSeek(5)}
                  className="grid size-8 place-items-center rounded-full text-violet-300/70 hover:text-tx-hover hover:bg-violet-950/30 transition"
                  aria-label="Forward 5 seconds"
                >
                  <FastForward className="size-4" />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePlayFullSong}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] py-2.5 text-xs font-semibold text-tx-primary transition hover:bg-[#0f021a]/[0.09]"
                >
                  <Play className="size-3.5" />
                  Play Full Song
                </button>
                <button
                  onClick={handleAddToQueue}
                  disabled={isAddedToQueue}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-violet-500/20 bg-[#0f021a]/[0.04] py-2.5 text-xs font-semibold text-tx-primary transition hover:bg-[#0f021a]/[0.09] disabled:opacity-50"
                >
                  {isAddedToQueue ? (
                    <>
                      <Check className="size-3.5 text-emerald-400" />
                      Added
                    </>
                  ) : (
                    <>
                      <ListPlus className="size-3.5" />
                      Add to Queue
                    </>
                  )}
                </button>
              </div>

              {/* Currently Playing Indicator */}
              {isCurrentlyPlaying && (
                <div className="flex items-center gap-2 rounded-lg border border-violet-500/20 bg-violet-500/5 p-2">
                  <div className="flex items-center gap-0.5">
                    {[...Array(3)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="w-0.5 bg-violet-500 rounded-full"
                        animate={{ height: [4, 8, 4] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-violet-300">Currently playing</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
