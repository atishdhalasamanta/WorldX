"use client";

import { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, Play, Trash2 } from "lucide-react";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { SongCard, type Song } from "@/components/shared/SongCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { MediaImage } from "@/components/media";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { formatDuration } from "@/lib/utils";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { clearUserHistory } from "@/lib/services/analytics";
import { LibrarySearch } from "@/components/library/LibrarySearch";

interface HistoryTabProps {
  songs: Song[];
}

export function HistoryTab({ songs: initialSongs }: HistoryTabProps) {
  const { user } = useUser();
  const { playSong: requestPlaySong } = usePlaybackAccess();
  const [songs, setSongs] = useState<Song[]>(initialSongs);
  const [isClearing, setIsClearing] = useState(false);
  const [filteredSongs, setFilteredSongs] = useState<Song[]>(initialSongs);

  const genres = useMemo(() => {
    const genreSet = new Set<string>();
    songs.forEach((song) => {
      if (song.genre) genreSet.add(song.genre);
    });
    return Array.from(genreSet).sort();
  }, [songs]);

  const artists = useMemo(() => {
    const artistMap = new Map<string, string>();
    songs.forEach((song) => {
      const artistNames = song.artists?.map((a) => a.name).join(" ") || song.artist;
      if (artistNames) artistMap.set(artistNames, artistNames);
    });
    return Array.from(artistMap.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [songs]);

  const handleFilteredChange = useCallback((filtered: Song[]) => {
    setFilteredSongs(filtered);
  }, []);

  const handleClearHistory = useCallback(async () => {
    if (!user?.id) return;
    if (!confirm("Are you sure you want to clear your listening history?")) return;

    setIsClearing(true);
    try {
      const res = await clearUserHistory(user.id);
      if (res.success) {
        setSongs([]);
        toast.success("Listening history cleared");
      } else {
        toast.error("Failed to clear history");
      }
    } catch {
      toast.error("Error clearing history");
    } finally {
      setIsClearing(false);
    }
  }, [user]);

  if (songs.length === 0) {
    return (
      <div className="mt-12">
        <EmptyState
          icon={Clock}
          title="No listening history"
          description="Songs you play will appear here."
          variant="fullscreen"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-cyan-100">History</h2>
          <p className="text-sm text-cyan-300/50 mt-0.5">{filteredSongs.length} tracks</p>
        </div>
        <button
          onClick={handleClearHistory}
          disabled={isClearing || songs.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs font-semibold text-red-300 hover:bg-red-500/20 hover:border-red-500/50 transition-all disabled:opacity-40"
        >
          <Trash2 className="size-3.5" />
          <span>{isClearing ? "Clearing..." : "Clear History"}</span>
        </button>
      </div>

      <LibrarySearch
        songs={songs}
        onFilteredChange={handleFilteredChange}
        placeholder="Search history..."
        genres={genres}
        artists={artists}
      />

      <div className="space-y-1">
        {filteredSongs.map((song, index) => {
          const artistName =
            (song as { artists?: Array<{ name: string }> }).artists?.[0]?.name ||
            song.artist ||
            "Unknown Artist";

          return (
            <motion.div
              key={song.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className="group flex items-center gap-4 rounded-xl p-3 border border-cyan-500/10 bg-[#060a1a]/30 hover:bg-[#060a1a]/50 hover:border-cyan-500/20 transition-all duration-200 cursor-pointer"
              onClick={() =>
                requestPlaySong(
                  mapDbSongToPlayer({
                    ...song,
                    lyrics_type: song.lyrics_type as "plain" | "lrc" | null | undefined,
                  }),
                  { openFullScreen: false },
                )
              }
            >
              <div className="w-7 text-center shrink-0">
                <span className="text-xs font-black text-cyan-300/40">{index + 1}</span>
              </div>

              <div className="relative size-12 shrink-0 rounded-lg overflow-hidden border border-cyan-500/10">
                <MediaImage
                  src={song.cover_url}
                  alt={song.title}
                  aspectRatio="square"
                  fallbackType="song"
                  className="object-cover w-full h-full"
                  sizes="48px"
                  unoptimized
                />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-cyan-100 group-hover:text-cyan-200 transition-colors truncate">
                  {song.title}
                </h3>
                <Link
                  href={
                    (song as { artists?: Array<{ slug: string }> }).artists?.[0]?.slug
                      ? `/artists/${(song as { artists?: Array<{ slug: string }> }).artists![0].slug}`
                      : `/artists/${song.artist_id || ""}`
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="truncate text-xs text-cyan-300/50 hover:text-cyan-300 transition-colors"
                >
                  {artistName}
                </Link>
              </div>

              {song.duration && (
                <span className="text-xs text-cyan-300/40 font-mono shrink-0">
                  {formatDuration(song.duration)}
                </span>
              )}

              <div className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <Play className="size-4 text-cyan-300 fill-current" />
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="border-t border-cyan-500/10 pt-6 mt-8">
        <h3 className="text-lg font-semibold text-cyan-200 mb-4">Recently Added</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
          {songs.slice(0, 12).map((song, index) => (
            <SongCard
              key={`recent-${song.id}`}
              song={song}
              index={index}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
