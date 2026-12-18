"use client";

import React, { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import {
  Play,
  Pause,
  Calendar,
  MoreVertical,
  Edit3,
  Trash2,
  Music,
  ExternalLink,
  Volume2,
} from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { MoodBadge } from "./MoodBadge";
import type { TimeCapsuleMemory } from "@/types/time-capsule";

interface MemoryCardProps {
  memory: TimeCapsuleMemory;
  onView: (memory: TimeCapsuleMemory) => void;
  onEdit: (memory: TimeCapsuleMemory) => void;
  onDelete: (memory: TimeCapsuleMemory) => void;
}

export function MemoryCard({
  memory,
  onView,
  onEdit,
  onDelete,
}: MemoryCardProps) {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const { playSong, togglePlay } = usePlaybackAccess();

  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrentPlaying = Boolean(
    currentSong &&
      ((memory.song_id && currentSong.id === memory.song_id) ||
        currentSong.title.toLowerCase() === memory.song_title.toLowerCase())
  );

  const hasAudio = Boolean(memory.song_audio_url && memory.song_audio_url.trim() !== "");

  const handlePlayToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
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
    month: "short",
    day: "numeric",
  });

  return (
    <div
      onClick={() => onView(memory)}
      className="group relative flex flex-col justify-between p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#0c0f24]/80 via-[#070918]/80 to-[#03040e]/90 border border-cyan-500/15 hover:border-cyan-400/40 shadow-lg hover:shadow-[0_0_30px_rgba(6,182,212,0.15)] transition-all duration-300 cursor-pointer overflow-hidden"
    >
      {/* Ambient background hover glow */}
      <div className="absolute -top-16 -right-16 size-36 rounded-full bg-cyan-500/10 group-hover:bg-cyan-500/20 blur-2xl transition-all pointer-events-none" />

      {/* Top section: Artwork, metadata, actions */}
      <div className="flex items-start gap-4">
        {/* Cover image with play button overlay */}
        <div className="relative size-16 sm:size-20 rounded-xl overflow-hidden bg-slate-900 border border-white/10 shrink-0 shadow-md">
          {memory.song_image ? (
            <SafeImage
              src={memory.song_image}
              alt={memory.song_title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="80px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-cyan-400/40">
              <Music className="size-8" />
            </div>
          )}

          {/* Audio Playing visualizer indicator */}
          {isCurrentPlaying && isPlaying && (
            <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-cyan-400/40 flex items-center gap-0.5 z-10">
              <span className="w-0.5 h-2 bg-cyan-400 animate-pulse" />
              <span className="w-0.5 h-3 bg-cyan-400 animate-pulse delay-75" />
              <span className="w-0.5 h-1.5 bg-cyan-400 animate-pulse delay-150" />
            </div>
          )}

          {/* Play/Pause overlay */}
          {hasAudio && (
            <button
              type="button"
              onClick={handlePlayToggle}
              className="absolute inset-0 bg-black/45 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
              aria-label={isCurrentPlaying && isPlaying ? "Pause soundtrack" : "Play soundtrack"}
            >
              <div className="size-9 rounded-full bg-cyan-400 text-black flex items-center justify-center shadow-md shadow-cyan-400/30 hover:scale-110 transition-transform">
                {isCurrentPlaying && isPlaying ? (
                  <Pause className="size-4 fill-black" />
                ) : (
                  <Play className="size-4 fill-black ml-0.5" />
                )}
              </div>
            </button>
          )}
        </div>

        {/* Info & menu */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <MoodBadge mood={memory.mood} size="sm" />
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(!menuOpen);
                }}
                className="size-7 rounded-lg hover:bg-white/10 text-tx-muted hover:text-tx-hover flex items-center justify-center transition-colors"
                aria-label="Memory actions"
              >
                <MoreVertical className="size-4" />
              </button>

              {menuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-full mt-1 w-36 rounded-xl bg-[#0e1022] border border-cyan-500/25 shadow-xl py-1 z-30 space-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onView(memory);
                    }}
                    className="w-full px-3 py-1.5 text-xs text-left text-tx-primary hover:text-tx-hover hover:bg-cyan-500/15 flex items-center gap-2"
                  >
                    <ExternalLink className="size-3.5 text-cyan-400" />
                    <span>View Details</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(memory);
                    }}
                    className="w-full px-3 py-1.5 text-xs text-left text-tx-primary hover:text-tx-hover hover:bg-cyan-500/15 flex items-center gap-2"
                  >
                    <Edit3 className="size-3.5 text-indigo-400" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(memory);
                    }}
                    className="w-full px-3 py-1.5 text-xs text-left text-rose-400 hover:text-rose-300 hover:bg-rose-500/15 flex items-center gap-2"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Memory Title or Song Title */}
          {memory.memory_title ? (
            <>
              <h3 className="text-sm font-bold text-tx-heading group-hover:text-cyan-200 transition-colors truncate">
                {memory.memory_title}
              </h3>
              <p className="text-xs text-cyan-200/70 truncate flex items-center gap-1.5 mt-0.5">
                <span>{memory.song_title}</span>
                <span className="text-tx-muted">•</span>
                <span className="text-tx-muted">{memory.song_artist}</span>
              </p>
            </>
          ) : (
            <>
              <h3 className="text-sm font-bold text-tx-heading group-hover:text-cyan-200 transition-colors truncate">
                {memory.song_title}
              </h3>
              <p className="text-xs text-cyan-200/70 truncate mt-0.5">
                {memory.song_artist}
              </p>
            </>
          )}

          {/* Date pill */}
          <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-tx-muted">
            <Calendar className="size-3 text-cyan-400/70" />
            <span>{formattedDate}</span>
          </div>
        </div>
      </div>

      {/* Notes / Story excerpt */}
      {memory.notes && (
        <div className="mt-3 pt-3 border-t border-white/5">
          <p className="text-xs text-cyan-100/70 line-clamp-2 leading-relaxed italic">
            &ldquo;{memory.notes}&rdquo;
          </p>
        </div>
      )}

      {/* Bottom status / quick play */}
      <div className="mt-3 flex items-center justify-between pt-2 border-t border-white/[0.04]">
        {hasAudio ? (
          <button
            type="button"
            onClick={handlePlayToggle}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg transition-colors ${
              isCurrentPlaying && isPlaying
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                : "text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
            }`}
          >
            {isCurrentPlaying && isPlaying ? (
              <>
                <Volume2 className="size-3.5 animate-pulse" />
                <span>Playing</span>
              </>
            ) : (
              <>
                <Play className="size-3 fill-current" />
                <span>Play Song</span>
              </>
            )}
          </button>
        ) : (
          <span className="text-[10px] text-amber-300/80 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
            Track Archived
          </span>
        )}

        <span className="text-[11px] text-tx-muted group-hover:text-cyan-300/80 transition-colors">
          View Story →
        </span>
      </div>
    </div>
  );
}
