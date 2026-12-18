"use client";

import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  LayoutGrid,
  ListFilter,
  Clock,
  Radio,
  Trash2,
  AlertTriangle,
  Heart,
  TrendingUp,
} from "lucide-react";
import { usePlayerStore } from "@/lib/playerStore";
import { getUserMemories, deleteMemory } from "@/app/actions/time-capsule";
import { MemoryCard } from "./MemoryCard";
import { CreateMemoryModal } from "./CreateMemoryModal";
import { MemoryDetailModal } from "./MemoryDetailModal";
import { MoodBadge } from "./MoodBadge";
import type {
  TimeCapsuleMemory,
  MoodType,
  DateRangeFilter,
} from "@/types/time-capsule";

interface TimeCapsuleClientProps {
  initialMemories: TimeCapsuleMemory[];
}

const MOODS_FILTER: Array<{ label: string; value: MoodType | "ALL" }> = [
  { label: "All Moods", value: "ALL" },
  { label: "Happy", value: "Happy" },
  { label: "Nostalgic", value: "Nostalgic" },
  { label: "Peaceful", value: "Peaceful" },
  { label: "Energetic", value: "Energetic" },
  { label: "Reflective", value: "Reflective" },
  { label: "Romantic", value: "Romantic" },
  { label: "Melancholic", value: "Melancholic" },
];

const DATE_RANGES: Array<{ label: string; value: DateRangeFilter }> = [
  { label: "All Time", value: "all" },
  { label: "Last 7 Days", value: "7d" },
  { label: "Last 30 Days", value: "30d" },
  { label: "This Year", value: "this-year" },
];

export function TimeCapsuleClient({ initialMemories }: TimeCapsuleClientProps) {
  const currentPlayingSong = usePlayerStore((s) => s.currentSong);

  // Memories state
  const [memories, setMemories] = useState<TimeCapsuleMemory[]>(initialMemories);

  // Filters & Sorting state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState<MoodType | "ALL">("ALL");
  const [dateRange, setDateRange] = useState<DateRangeFilter>("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [viewMode, setViewMode] = useState<"grid" | "timeline">("grid");

  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<TimeCapsuleMemory | null>(null);
  const [detailMemory, setDetailMemory] = useState<TimeCapsuleMemory | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<TimeCapsuleMemory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Quick capsule playing song trigger
  const [prefillSong, setPrefillSong] = useState<{
    id?: string;
    title: string;
    artist: string;
    image?: string;
    audio?: string;
    duration?: number;
  } | null>(null);

  // Reload memories from server
  const refreshMemories = async () => {
    const res = await getUserMemories();
    if (res.success && res.data) {
      setMemories(res.data);
    }
  };

  // Filtered and sorted memories
  const filteredMemories = useMemo(() => {
    let list = [...memories];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (m) =>
          m.song_title.toLowerCase().includes(q) ||
          m.song_artist.toLowerCase().includes(q) ||
          (m.memory_title && m.memory_title.toLowerCase().includes(q)) ||
          (m.notes && m.notes.toLowerCase().includes(q))
      );
    }

    // Mood filter
    if (selectedMood !== "ALL") {
      list = list.filter((m) => m.mood === selectedMood);
    }

    // Date range filter
    if (dateRange !== "all") {
      const now = new Date();
      let cutoff: Date | null = null;
      if (dateRange === "7d") {
        cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (dateRange === "30d") {
        cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (dateRange === "this-year") {
        cutoff = new Date(now.getFullYear(), 0, 1);
      }

      if (cutoff) {
        const cutoffStr = cutoff.toISOString().split("T")[0];
        list = list.filter((m) => m.memory_date >= cutoffStr);
      }
    }

    // Sort order
    const isOldest = sortOrder === "oldest";
    list.sort((a, b) => {
      const dateCmp = isOldest
        ? a.memory_date.localeCompare(b.memory_date)
        : b.memory_date.localeCompare(a.memory_date);
      if (dateCmp !== 0) return dateCmp;
      return isOldest
        ? a.created_at.localeCompare(b.created_at)
        : b.created_at.localeCompare(a.created_at);
    });

    return list;
  }, [memories, searchQuery, selectedMood, dateRange, sortOrder]);

  // Aggregated Stats
  const stats = useMemo(() => {
    if (memories.length === 0) {
      return {
        total: 0,
        topMood: null as MoodType | null,
        uniqueArtists: 0,
      };
    }

    const moodCounts = new Map<MoodType, number>();
    const artists = new Set<string>();

    for (const m of memories) {
      moodCounts.set(m.mood, (moodCounts.get(m.mood) || 0) + 1);
      if (m.song_artist) artists.add(m.song_artist.toLowerCase().trim());
    }

    let topMood: MoodType | null = null;
    let max = 0;
    for (const [m, c] of moodCounts.entries()) {
      if (c > max) {
        max = c;
        topMood = m;
      }
    }

    return {
      total: memories.length,
      topMood,
      uniqueArtists: artists.size,
    };
  }, [memories]);

  // Handlers
  const handleOpenCreateNew = () => {
    setEditingMemory(null);
    setPrefillSong(null);
    setIsCreateOpen(true);
  };

  const handleQuickCapsuleCurrent = () => {
    if (!currentPlayingSong) return;
    setEditingMemory(null);
    setPrefillSong({
      id: currentPlayingSong.id,
      title: currentPlayingSong.title,
      artist: currentPlayingSong.artist,
      image: currentPlayingSong.image,
      audio: currentPlayingSong.audio,
      duration: currentPlayingSong.duration,
    });
    setIsCreateOpen(true);
  };

  const handleEdit = (memory: TimeCapsuleMemory) => {
    setEditingMemory(memory);
    setPrefillSong(null);
    setIsCreateOpen(true);
  };

  const handleDeleteRequest = (memory: TimeCapsuleMemory) => {
    setDeleteTarget(memory);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await deleteMemory(deleteTarget.id);
      if (res.success) {
        setMemories((prev) => prev.filter((m) => m.id !== deleteTarget.id));
        if (detailMemory?.id === deleteTarget.id) {
          setDetailMemory(null);
        }
      }
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleMemorySaved = (saved: TimeCapsuleMemory) => {
    setMemories((prev) => {
      const idx = prev.findIndex((m) => m.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
    refreshMemories();
  };

  return (
    <div className="min-h-screen text-tx-primary pb-28">
      {/* Ambient background gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-10 left-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[140px]" />
        <div className="absolute top-40 right-10 w-[450px] h-[450px] bg-cyan-500/10 rounded-full blur-[130px]" />
        <div className="absolute bottom-20 left-10 w-[400px] h-[400px] bg-fuchsia-600/10 rounded-full blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-8">
        {/* Hero Section */}
        <div className="relative rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-[#0c0f2b]/90 via-[#07091a]/85 to-[#03040e]/95 border border-cyan-500/20 shadow-[0_0_60px_rgba(6,182,212,0.12)] overflow-hidden">
          {/* Subtle Grid Pattern Overlay */}
          <div
            className="absolute inset-0 opacity-10 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0)`,
              backgroundSize: "28px 28px",
            }}
          />

          <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-semibold uppercase tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                <Sparkles className="size-3.5 text-cyan-300 animate-pulse" />
                <span>Personal Sonic Journal</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-tx-heading">
                TuneX{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-indigo-400">
                  Time Capsule
                </span>
              </h1>

              <p className="text-sm sm:text-base text-cyan-100/70 leading-relaxed">
                Preserve moments in time with the songs that defined them. Every
                memory captures the music, emotional mood, personal reflections, and
                exact date to replay forever.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              {currentPlayingSong && (
                <button
                  type="button"
                  onClick={handleQuickCapsuleCurrent}
                  className="flex-1 lg:flex-initial px-5 py-3 rounded-2xl text-xs sm:text-sm font-semibold text-tx-primary bg-white/5 hover:bg-white/10 border border-fuchsia-400/30 hover:border-fuchsia-400/60 shadow-[0_0_20px_rgba(217,70,239,0.2)] flex items-center justify-center gap-2.5 transition-all group"
                >
                  <Radio className="size-4 text-fuchsia-400 animate-pulse" />
                  <span>Capsule Playing Track</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleOpenCreateNew}
                className="flex-1 lg:flex-initial px-6 py-3 rounded-2xl text-xs sm:text-sm font-semibold text-black bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-300 hover:scale-[1.02] active:scale-95 shadow-[0_0_25px_rgba(6,182,212,0.4)] flex items-center justify-center gap-2 transition-all"
              >
                <Plus className="size-4 stroke-[3]" />
                <span>Record New Memory</span>
              </button>
            </div>
          </div>

          {/* Stats Ribbon */}
          {memories.length > 0 && (
            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/5">
                <div className="size-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
                  <Clock className="size-5" />
                </div>
                <div>
                  <p className="text-lg font-bold text-tx-primary leading-tight">
                    {stats.total}
                  </p>
                  <p className="text-[11px] text-cyan-200/60 uppercase font-medium">
                    Capsuled Memories
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/5">
                <div className="size-10 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/30 flex items-center justify-center text-fuchsia-300">
                  <Heart className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-tx-primary leading-tight flex items-center gap-1.5">
                    {stats.topMood ? (
                      <MoodBadge mood={stats.topMood} size="sm" />
                    ) : (
                      "N/A"
                    )}
                  </p>
                  <p className="text-[11px] text-cyan-200/60 uppercase font-medium mt-0.5">
                    Dominant Emotion
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/5 col-span-2 sm:col-span-1">
                <div className="size-10 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                  <TrendingUp className="size-5" />
                </div>
                <div>
                  <p className="text-lg font-bold text-tx-heading leading-tight">
                    {stats.uniqueArtists}
                  </p>
                  <p className="text-[11px] text-cyan-200/60 uppercase font-medium">
                    Unique Artists
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Toolbar & Filters */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-tx-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by song, artist, title, or journal notes..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#090b1c]/80 border border-cyan-500/20 focus:border-cyan-400/60 text-xs sm:text-sm text-tx-metadata placeholder-white/30 outline-none transition-all shadow-inner"
              />
            </div>

            {/* Date range & Sort Controls */}
            <div className="flex items-center gap-2">
              {/* Date range select */}
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
                className="px-3 py-2 rounded-xl bg-[#090b1c]/80 border border-cyan-500/20 text-xs text-cyan-100 font-medium outline-none focus:border-cyan-400 cursor-pointer"
              >
                {DATE_RANGES.map((r) => (
                  <option key={r.value} value={r.value} className="bg-[#090b1c]">
                    {r.label}
                  </option>
                ))}
              </select>

              {/* Sort Toggle */}
              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) => (prev === "newest" ? "oldest" : "newest"))
                }
                className="px-3 py-2 rounded-xl bg-[#090b1c]/80 hover:bg-white/10 border border-cyan-500/20 text-xs text-cyan-200/80 hover:text-tx-hover flex items-center gap-1.5 transition-colors"
                title={`Sort: ${sortOrder === "newest" ? "Newest First" : "Oldest First"}`}
              >
                <ArrowUpDown className="size-3.5 text-cyan-400" />
                <span className="hidden sm:inline">
                  {sortOrder === "newest" ? "Newest" : "Oldest"}
                </span>
              </button>

              {/* View Mode Toggle */}
              <button
                type="button"
                onClick={() =>
                  setViewMode((prev) => (prev === "grid" ? "timeline" : "grid"))
                }
                className="px-3 py-2 rounded-xl bg-[#090b1c]/80 hover:bg-white/10 border border-cyan-500/20 text-xs text-cyan-200/80 hover:text-tx-hover flex items-center gap-1.5 transition-colors"
                title={`Switch view to ${viewMode === "grid" ? "Timeline" : "Grid"}`}
              >
                {viewMode === "grid" ? (
                  <ListFilter className="size-3.5 text-fuchsia-400" />
                ) : (
                  <LayoutGrid className="size-3.5 text-cyan-400" />
                )}
                <span className="hidden sm:inline">
                  {viewMode === "grid" ? "Timeline" : "Grid"}
                </span>
              </button>
            </div>
          </div>

          {/* Mood Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hidden">
            <span className="text-xs font-semibold text-tx-muted uppercase tracking-wider shrink-0 flex items-center gap-1 mr-1">
              <Filter className="size-3" />
              <span>Mood:</span>
            </span>
            {MOODS_FILTER.map((m) => {
              const isActive = selectedMood === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setSelectedMood(m.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-cyan-500/25 border border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.3)] scale-105"
                      : "bg-white/5 border border-white/10 text-tx-muted hover:text-tx-hover hover:bg-white/10"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Memories Content */}
        {filteredMemories.length > 0 ? (
          viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredMemories.map((memory) => (
                <MemoryCard
                  key={memory.id}
                  memory={memory}
                  onView={setDetailMemory}
                  onEdit={handleEdit}
                  onDelete={handleDeleteRequest}
                />
              ))}
            </div>
          ) : (
            // Timeline View
            <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-cyan-500/40 before:via-fuchsia-500/40 before:to-indigo-500/20">
              {filteredMemories.map((memory) => (
                <div key={memory.id} className="relative group">
                  {/* Timeline bullet dot */}
                  <div className="absolute -left-6 sm:-left-8 top-6 size-4 rounded-full bg-[#080914] border-2 border-cyan-400 group-hover:border-fuchsia-400 group-hover:scale-125 transition-all shadow-[0_0_10px_rgba(6,182,212,0.6)]" />
                  <MemoryCard
                    memory={memory}
                    onView={setDetailMemory}
                    onEdit={handleEdit}
                    onDelete={handleDeleteRequest}
                  />
                </div>
              ))}
            </div>
          )
        ) : memories.length === 0 ? (
          // Empty state: No memories recorded yet
          <div className="text-center py-20 px-4 rounded-3xl bg-gradient-to-b from-[#090b1c]/60 to-[#04050d]/80 border border-cyan-500/15 p-8 max-w-2xl mx-auto space-y-5">
            <div className="size-20 mx-auto rounded-3xl bg-gradient-to-tr from-fuchsia-600/20 to-cyan-500/20 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_35px_rgba(6,182,212,0.2)]">
              <Sparkles className="size-10 text-cyan-300 animate-pulse" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-tx-heading">
                Your Time Capsule is Waiting
              </h2>
              <p className="text-sm text-cyan-200/60 max-w-md mx-auto leading-relaxed">
                You haven&apos;t capsuled any musical memories yet. Play a song or
                record a moment to start your personal musical journal.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {currentPlayingSong && (
                <button
                  type="button"
                  onClick={handleQuickCapsuleCurrent}
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-tx-primary bg-white/5 hover:bg-white/10 border border-fuchsia-400/40 shadow-[0_0_15px_rgba(217,70,239,0.25)] flex items-center gap-2 transition-all"
                >
                  <Radio className="size-4 text-fuchsia-400" />
                  <span>Capsule Currently Playing Song</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleOpenCreateNew}
                className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-black bg-gradient-to-r from-cyan-400 to-teal-300 hover:from-cyan-300 hover:to-teal-200 shadow-[0_0_20px_rgba(6,182,212,0.4)] flex items-center gap-2 transition-all hover:scale-105"
              >
                <Plus className="size-4 stroke-[3]" />
                <span>Record First Memory</span>
              </button>
            </div>
          </div>
        ) : (
          // Filtered empty state (no matches)
          <div className="text-center py-16 px-4 rounded-3xl bg-white/[0.02] border border-white/5 space-y-4">
            <Search className="size-10 text-tx-muted mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-tx-heading">
                No memories found matching your filters
              </h3>
              <p className="text-xs text-tx-muted">
                Try clearing your search query or selecting a different mood or date range.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedMood("ALL");
                setDateRange("all");
              }}
              className="px-4 py-2 rounded-xl text-xs font-medium text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateMemoryModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleMemorySaved}
        initialSong={prefillSong}
        editMemory={editingMemory}
      />

      <MemoryDetailModal
        memory={detailMemory}
        isOpen={Boolean(detailMemory)}
        onClose={() => setDetailMemory(null)}
        onEdit={handleEdit}
        onDelete={handleDeleteRequest}
      />

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 rounded-3xl bg-gradient-to-b from-[#0e1022] to-[#060710] border border-rose-500/30 shadow-[0_0_40px_rgba(244,63,94,0.2)] space-y-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-tx-heading">Delete Memory</h3>
                <p className="text-xs text-rose-200/70">
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-tx-muted leading-relaxed">
              Are you sure you want to delete your musical memory for &quot;
              <span className="text-tx-primary font-semibold">
                {deleteTarget.song_title}
              </span>
              &quot;?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-tx-muted hover:text-tx-hover hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl text-xs font-semibold text-tx-primary bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-600/30 transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                <span>{isDeleting ? "Deleting..." : "Delete Permanently"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
