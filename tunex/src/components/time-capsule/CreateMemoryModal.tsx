"use client";

import React, { useState, useEffect, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import {
  X,
  Sparkles,
  Music,
  Calendar,
  Search,
  Check,
  AlertCircle,
  Loader2,
  Radio,
} from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import {
  createMemory,
  updateMemory,
  searchCatalogueSongs,
} from "@/app/actions/time-capsule";
import { MOOD_CONFIGS } from "./MoodBadge";
import type { TimeCapsuleMemory, MoodType } from "@/types/time-capsule";

interface SelectedSongData {
  id?: string | null;
  title: string;
  artist: string;
  image?: string | null;
  audio?: string | null;
  duration?: number | null;
}

interface CreateMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (memory: TimeCapsuleMemory) => void;
  initialSong?: SelectedSongData | null;
  editMemory?: TimeCapsuleMemory | null;
}

const ALL_MOODS: MoodType[] = [
  "Happy",
  "Nostalgic",
  "Peaceful",
  "Energetic",
  "Reflective",
  "Romantic",
  "Melancholic",
];

function CreateMemoryModalContent({
  onClose,
  onSuccess,
  initialSong,
  editMemory,
}: CreateMemoryModalProps) {
  const currentPlayingSong = usePlayerStore((s) => s.currentSong);

  // Initialize state directly from props without cascading renders in useEffect
  const [selectedSong, setSelectedSong] = useState<SelectedSongData | null>(() => {
    if (editMemory) {
      return {
        id: editMemory.song_id,
        title: editMemory.song_title,
        artist: editMemory.song_artist,
        image: editMemory.song_image,
        audio: editMemory.song_audio_url,
        duration: editMemory.song_duration,
      };
    }
    if (initialSong) return initialSong;
    if (currentPlayingSong) {
      return {
        id: currentPlayingSong.id,
        title: currentPlayingSong.title,
        artist: currentPlayingSong.artist,
        image: currentPlayingSong.image,
        audio: currentPlayingSong.audio,
        duration: currentPlayingSong.duration,
      };
    }
    return null;
  });

  const [memoryTitle, setMemoryTitle] = useState(() => editMemory?.memory_title || "");
  const [notes, setNotes] = useState(() => editMemory?.notes || "");
  const [mood, setMood] = useState<MoodType>(() => editMemory?.mood || "Nostalgic");
  const [memoryDate, setMemoryDate] = useState(
    () => editMemory?.memory_date || new Date().toISOString().split("T")[0]
  );

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [rawSearchResults, setRawSearchResults] = useState<SelectedSongData[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Derived search results
  const searchResults = searchQuery.trim().length >= 2 ? rawSearchResults : [];

  // Submission state
  const [isSubmitting, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Debounced search for songs
  useEffect(() => {
    if (searchQuery.trim().length < 2) return;

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchCatalogueSongs(searchQuery);
        setRawSearchResults(results);
        setShowSearchDropdown(true);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setIsSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectSong = (song: SelectedSongData) => {
    setSelectedSong(song);
    setShowSearchDropdown(false);
    setSearchQuery("");
    setErrorMsg(null);
  };

  const setDatePreset = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    setMemoryDate(d.toISOString().split("T")[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedSong) {
      setErrorMsg("Please select a song for this musical memory.");
      return;
    }

    if (!selectedSong.title.trim()) {
      setErrorMsg("Song title cannot be empty.");
      return;
    }

    startTransition(async () => {
      if (editMemory) {
        // Update existing memory
        const res = await updateMemory(editMemory.id, {
          memory_title: memoryTitle.trim() || null,
          notes: notes.trim() || null,
          mood,
          memory_date: memoryDate,
        });

        if (res.success && res.data) {
          setSuccessMsg("Memory updated successfully!");
          setTimeout(() => {
            onSuccess(res.data!);
            onClose();
          }, 400);
        } else {
          setErrorMsg(res.error || "Failed to update memory.");
        }
      } else {
        // Create new memory
        const res = await createMemory({
          song_id: selectedSong.id || null,
          song_title: selectedSong.title,
          song_artist: selectedSong.artist,
          song_image: selectedSong.image || null,
          song_audio_url: selectedSong.audio || null,
          song_duration: selectedSong.duration || null,
          memory_title: memoryTitle.trim() || null,
          notes: notes.trim() || null,
          mood,
          memory_date: memoryDate,
        });

        if (res.success && res.data) {
          setSuccessMsg("Musical memory preserved in your Time Capsule!");
          setTimeout(() => {
            onSuccess(res.data!);
            onClose();
          }, 450);
        } else {
          setErrorMsg(res.error || "Failed to preserve memory.");
        }
      }
    });
  };

  return (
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
        className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-gradient-to-b from-[#0c0d1c] via-[#080914] to-[#04050c] border border-cyan-500/20 shadow-[0_0_50px_rgba(6,182,212,0.15)] overflow-hidden z-10"
      >
        {/* Neon Glow accents */}
        <div className="absolute -top-24 -left-24 w-56 h-56 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-fuchsia-500/15 blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative flex items-center justify-between px-6 py-5 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-gradient-to-tr from-fuchsia-600/30 to-cyan-500/30 border border-fuchsia-400/30 flex items-center justify-center shadow-[0_0_15px_rgba(217,70,239,0.3)]">
              <Sparkles className="size-5 text-fuchsia-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-tx-heading tracking-wide flex items-center gap-2">
                {editMemory ? "Edit Memory" : "Record Musical Memory"}
              </h2>
              <p className="text-xs text-cyan-200/60">
                {editMemory
                  ? "Modify your reflection, mood, or memory date"
                  : "Preserve this song and the moment it belongs to"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-9 rounded-xl bg-white/5 hover:bg-white/10 text-tx-muted hover:text-tx-hover flex items-center justify-center transition-colors border border-white/5"
            aria-label="Close modal"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Error or Success feedback banners */}
          {errorMsg && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              <AlertCircle className="size-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
              <Check className="size-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Song Selection / Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-cyan-300/80">
                Soundtrack Track <span className="text-rose-400">*</span>
              </label>
              {currentPlayingSong && !editMemory && (
                <button
                  type="button"
                  onClick={() =>
                    handleSelectSong({
                      id: currentPlayingSong.id,
                      title: currentPlayingSong.title,
                      artist: currentPlayingSong.artist,
                      image: currentPlayingSong.image,
                      audio: currentPlayingSong.audio,
                      duration: currentPlayingSong.duration,
                    })
                  }
                  className="text-[11px] font-medium text-fuchsia-300 hover:text-fuchsia-200 flex items-center gap-1.5 transition-colors"
                >
                  <Radio className="size-3 animate-pulse text-fuchsia-400" />
                  <span>Use Playing Song</span>
                </button>
              )}
            </div>

            {selectedSong ? (
              <div className="relative flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-cyan-950/30 via-slate-900/40 to-purple-950/30 border border-cyan-500/20 shadow-inner group">
                <div className="flex items-center gap-3.5 overflow-hidden">
                  <div className="relative size-14 rounded-xl overflow-hidden bg-slate-800/80 border border-white/10 shrink-0">
                    {selectedSong.image ? (
                      <SafeImage
                        src={selectedSong.image}
                        alt={selectedSong.title}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-cyan-400/50">
                        <Music className="size-6" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-tx-metadata truncate">
                      {selectedSong.title}
                    </p>
                    <p className="text-xs text-cyan-200/70 truncate">
                      {selectedSong.artist}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-400/20">
                        Selected
                      </span>
                    </div>
                  </div>
                </div>

                {!editMemory && (
                  <button
                    type="button"
                    onClick={() => setSelectedSong(null)}
                    className="px-2.5 py-1 text-xs text-tx-muted hover:text-cyan-300 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    Change
                  </button>
                )}
              </div>
            ) : (
              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-tx-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search songs or artists to capsule..."
                    className="w-full pl-10 pr-10 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-cyan-400/50 focus:bg-white/[0.08] text-sm text-tx-primary placeholder-white/30 outline-none transition-all"
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 size-4 text-cyan-400 animate-spin" />
                  )}
                </div>

                {/* Dropdown Results */}
                {showSearchDropdown && searchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 max-h-48 overflow-y-auto rounded-2xl bg-[#0e1022] border border-cyan-500/30 shadow-2xl p-1.5 z-20 space-y-1">
                    {searchResults.map((song) => (
                      <button
                        key={song.id || `${song.title}-${song.artist}`}
                        type="button"
                        onClick={() => handleSelectSong(song)}
                        className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-cyan-500/15 text-left transition-colors group"
                      >
                        <div className="relative size-10 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                          {song.image ? (
                            <SafeImage
                              src={song.image}
                              alt={song.title}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          ) : (
                            <Music className="size-5 text-tx-muted m-auto" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-tx-metadata group-hover:text-cyan-200 truncate">
                            {song.title}
                          </p>
                          <p className="text-[11px] text-tx-muted truncate">
                            {song.artist}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Optional Memory Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="memory_title_input"
                className="text-xs font-semibold uppercase tracking-wider text-cyan-300/80"
              >
                Memory Title <span className="text-tx-muted normal-case font-normal">(optional)</span>
              </label>
              <span className="text-[10px] text-tx-muted">{memoryTitle.length}/100</span>
            </div>
            <input
              id="memory_title_input"
              type="text"
              maxLength={100}
              value={memoryTitle}
              onChange={(e) => setMemoryTitle(e.target.value)}
              placeholder="e.g. Midnight Highway Drive, Graduation Night, Rainy Café"
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:border-fuchsia-400/50 focus:bg-white/[0.08] text-sm text-tx-primary placeholder-white/25 outline-none transition-all"
            />
          </div>

          {/* Mood Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-cyan-300/80">
              Emotional Mood <span className="text-rose-400">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_MOODS.map((m) => {
                const isSelected = mood === m;
                const cfg = MOOD_CONFIGS[m];
                const Icon = cfg.icon;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                      isSelected
                        ? `${cfg.badgeBg} ${cfg.badgeBorder} ${cfg.badgeText} ${cfg.glow} border shadow-lg scale-105`
                        : "bg-white/5 border border-white/10 text-tx-muted hover:text-tx-hover hover:bg-white/10"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{m}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Memory Date */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="memory_date_input"
                className="text-xs font-semibold uppercase tracking-wider text-cyan-300/80"
              >
                Memory Date
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDatePreset(0)}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-tx-muted hover:text-tx-hover transition-colors"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setDatePreset(1)}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-tx-muted hover:text-tx-hover transition-colors"
                >
                  Yesterday
                </button>
                <button
                  type="button"
                  onClick={() => setDatePreset(365)}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-tx-muted hover:text-tx-hover transition-colors"
                >
                  1 Year Ago
                </button>
              </div>
            </div>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-cyan-400/60" />
              <input
                id="memory_date_input"
                type="date"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:border-cyan-400/50 text-sm text-tx-primary outline-none transition-all"
              />
            </div>
          </div>

          {/* Personal Notes / Story */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="memory_notes_input"
                className="text-xs font-semibold uppercase tracking-wider text-cyan-300/80"
              >
                Memory Reflection & Story <span className="text-tx-muted normal-case font-normal">(optional)</span>
              </label>
              <span className="text-[10px] text-tx-muted">{notes.length}/1000</span>
            </div>
            <textarea
              id="memory_notes_input"
              rows={4}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What was happening when you heard this? Where were you, who were you with, and how did it make you feel? Preserve the feeling forever..."
              className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 focus:border-fuchsia-400/50 focus:bg-white/[0.08] text-sm text-tx-primary placeholder-white/25 outline-none transition-all resize-none leading-relaxed"
            />
          </div>
        </form>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/5 bg-black/20 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-sm font-medium text-tx-muted hover:text-tx-hover hover:bg-white/5 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !selectedSong}
            className="relative px-6 py-2.5 rounded-xl font-semibold text-sm text-tx-primary bg-gradient-to-r from-cyan-500 via-indigo-600 to-fuchsia-600 hover:from-cyan-400 hover:to-fuchsia-500 shadow-[0_0_20px_rgba(6,182,212,0.35)] transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group overflow-hidden"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Preserving...</span>
              </>
            ) : (
              <>
                <Sparkles className="size-4 group-hover:rotate-12 transition-transform" />
                <span>{editMemory ? "Save Changes" : "Preserve Memory"}</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export function CreateMemoryModal(props: CreateMemoryModalProps) {
  if (!props.isOpen) return null;
  return (
    <AnimatePresence>
      <CreateMemoryModalContent {...props} />
    </AnimatePresence>
  );
}
