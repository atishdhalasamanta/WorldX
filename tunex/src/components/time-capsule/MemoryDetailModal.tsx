"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import {
  X,
  Play,
  Pause,
  Calendar,
  Clock,
  Edit3,
  Trash2,
  Music,
  Quote,
  AlertTriangle,
} from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { MoodBadge } from "./MoodBadge";
import type { TimeCapsuleMemory } from "@/types/time-capsule";

interface MemoryDetailModalProps {
  memory: TimeCapsuleMemory | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (memory: TimeCapsuleMemory) => void;
  onDelete: (memory: TimeCapsuleMemory) => void;
}

export function MemoryDetailModal({
  memory,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: MemoryDetailModalProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const { playSong, togglePlay } = usePlaybackAccess();

  if (!isOpen || !memory) return null;

  const isCurrentPlaying =
    Boolean(
      currentSong &&
        ((memory.song_id && currentSong.id === memory.song_id) ||
          currentSong.title.toLowerCase() === memory.song_title.toLowerCase())
    );

  const hasAudio = Boolean(memory.song_audio_url && memory.song_audio_url.trim() !== "");

  const handlePlayToggle = () => {
    if (!hasAudio) return;

    const targetSong = {
      id: memory.song_id || memory.id,
      title: memory.song_title,
      artist: memory.song_artist,
      image: memory.song_image || "/covers/default.png",
      audio: memory.song_audio_url || "",
      duration: memory.song_duration || undefined,
    };

    if (isCurrentPlaying) {
      togglePlay(targetSong);
    } else {
      void playSong(targetSong);
    }
  };

  const formattedDate = new Date(memory.memory_date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const recordedDate = new Date(memory.created_at).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#090b18]/85 backdrop-blur-xl"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
          className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-gradient-to-b from-[#0c0e22] via-[#070914] to-[#03040a] border border-cyan-500/20 shadow-[0_0_60px_rgba(6,182,212,0.18)] overflow-hidden z-10"
        >
          {/* Header image blur glow */}
          {memory.song_image && (
            <div className="absolute top-0 left-0 right-0 h-44 overflow-hidden pointer-events-none opacity-20">
              <SafeImage
                src={memory.song_image}
                alt=""
                fill
                className="object-cover blur-2xl scale-125"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#070914]/80 to-[#070914]" />
            </div>
          )}

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 z-20 size-9 rounded-xl bg-black/40 hover:bg-white/10 text-tx-muted hover:text-tx-hover flex items-center justify-center transition-colors border border-white/10"
            aria-label="Close detail modal"
          >
            <X className="size-4" />
          </button>

          {/* Content */}
          <div className="relative flex-1 overflow-y-auto px-6 sm:px-8 pt-8 pb-6 space-y-6">
            {/* Hero Track & Memory Info */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              {/* Artwork with play overlay */}
              <div className="relative size-32 sm:size-40 rounded-2xl overflow-hidden bg-slate-900 border border-white/15 shadow-[0_0_25px_rgba(0,0,0,0.5)] shrink-0 group">
                {memory.song_image ? (
                  <SafeImage
                    src={memory.song_image}
                    alt={memory.song_title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="160px"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-cyan-400/40">
                    <Music className="size-12" />
                  </div>
                )}

                {hasAudio && (
                  <button
                    type="button"
                    onClick={handlePlayToggle}
                    className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                    aria-label={isCurrentPlaying && isPlaying ? "Pause song" : "Play song"}
                  >
                    <div className="size-12 rounded-full bg-cyan-400 text-black flex items-center justify-center shadow-lg shadow-cyan-400/40 hover:scale-110 transition-transform">
                      {isCurrentPlaying && isPlaying ? (
                        <Pause className="size-5 fill-black" />
                      ) : (
                        <Play className="size-5 fill-black ml-0.5" />
                      )}
                    </div>
                  </button>
                )}
              </div>

              {/* Title, Artist, Mood, Date */}
              <div className="flex-1 text-center sm:text-left min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                  <MoodBadge mood={memory.mood} size="md" />
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-cyan-200/80">
                    <Calendar className="size-3.5 text-cyan-400" />
                    <span>{formattedDate}</span>
                  </span>
                </div>

                {memory.memory_title ? (
                  <>
                    <h1 className="text-xl sm:text-2xl font-bold text-tx-heading tracking-wide break-words">
                      {memory.memory_title}
                    </h1>
                    <p className="text-sm font-medium text-cyan-300/80 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
                      <Music className="size-3.5 text-fuchsia-400" />
                      <span>{memory.song_title}</span>
                      <span className="text-tx-muted">•</span>
                      <span className="text-tx-muted">{memory.song_artist}</span>
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="text-xl sm:text-2xl font-bold text-tx-heading tracking-wide break-words">
                      {memory.song_title}
                    </h1>
                    <p className="text-sm font-medium text-cyan-300/80 mt-1">
                      {memory.song_artist}
                    </p>
                  </>
                )}

                {/* Primary Play Button */}
                <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  {hasAudio ? (
                    <button
                      type="button"
                      onClick={handlePlayToggle}
                      className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-black bg-gradient-to-r from-cyan-400 to-teal-300 hover:from-cyan-300 hover:to-teal-200 shadow-[0_0_20px_rgba(6,182,212,0.4)] flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-95"
                    >
                      {isCurrentPlaying && isPlaying ? (
                        <>
                          <Pause className="size-4 fill-black" />
                          <span>Pause Soundtrack</span>
                        </>
                      ) : (
                        <>
                          <Play className="size-4 fill-black ml-0.5" />
                          <span>Play Soundtrack</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
                      <AlertTriangle className="size-4" />
                      <span>Track preserved (Audio stream archived)</span>
                    </div>
                  )}

                  <span className="text-[11px] text-tx-muted flex items-center gap-1">
                    <Clock className="size-3" />
                    <span>Preserved on {recordedDate}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Reflection Notes / Story */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300/80">
                <Quote className="size-3.5 text-fuchsia-400" />
                <span>Personal Story & Reflection</span>
              </div>

              {memory.notes ? (
                <div className="relative p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-white/[0.04] to-cyan-500/[0.03] border border-cyan-500/15 shadow-inner">
                  <p className="text-sm sm:text-base text-cyan-50/90 leading-relaxed whitespace-pre-wrap font-normal">
                    {memory.notes}
                  </p>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 text-center text-tx-muted text-xs italic">
                  No personal reflection written for this memory yet. Click &quot;Edit Reflection&quot; to write your story.
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-white/5 bg-black/30 shrink-0">
            <button
              type="button"
              onClick={() => {
                onDelete(memory);
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 transition-colors flex items-center gap-1.5"
            >
              <Trash2 className="size-3.5" />
              <span>Delete Memory</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onEdit(memory);
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-xs font-medium text-tx-primary hover:text-tx-hover bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center gap-1.5"
            >
              <Edit3 className="size-3.5 text-cyan-400" />
              <span>Edit Reflection</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
