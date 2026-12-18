"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Play, Pause } from "lucide-react";
import { SongCard, type Song } from "@/components/shared/SongCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { MediaImage } from "@/components/media";
import { useLikedSongs } from "@/lib/hooks/useLikedSongs";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { usePlayerStore } from "@/lib/playerStore";
import { formatDuration } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { LibrarySearch } from "@/components/library/LibrarySearch";

interface LikedSongsProps {
  songs: Song[];
}

export function LikedSongs({ songs }: LikedSongsProps) {
  const { playSong: requestPlaySong } = usePlaybackAccess();
  const { isLiked, toggleLike, likedSongIds, loading } = useLikedSongs();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  const displayedSongs = useMemo(
    () => songs.filter((song) => likedSongIds.has(String(song.id))),
    [songs, likedSongIds],
  );

  const [filteredSongs, setFilteredSongs] = useState(displayedSongs);

  const genres = useMemo(() => {
    const genreSet = new Set<string>();
    displayedSongs.forEach((song) => {
      if (song.genre) genreSet.add(song.genre);
    });
    return Array.from(genreSet).sort();
  }, [displayedSongs]);

  const artists = useMemo(() => {
    const artistMap = new Map<string, string>();
    displayedSongs.forEach((song) => {
      const artistNames = song.artists?.map((a) => a.name).join(" ") || song.artist;
      if (artistNames) artistMap.set(artistNames, artistNames);
    });
    return Array.from(artistMap.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [displayedSongs]);

  const handleFilteredChange = useCallback((songs: typeof displayedSongs) => {
    setFilteredSongs(songs);
  }, []);

  const handlePlay = useCallback(
    (song: Song) => {
      requestPlaySong({
        id: song.id,
        title: song.title,
        artist: song.artist,
        image: song.cover_url || "/covers/default.png",
        audio: song.audio_url || "",
        album: song.album,
        genre: song.genre,
        duration: song.duration,
        videoUrl: song.video_url || undefined,
        videoThumbnail: song.video_thumbnail || song.cover_url,
        hasVideo: song.has_video,
        videoDuration: song.duration,
        lyrics: song.lyrics,
        lyricsType: song.lyrics_type,
        hasLyrics: song.has_lyrics,
        isVerified: song.is_verified,
        plays: song.plays,
      }, { openFullScreen: false });
    },
    [requestPlaySong],
  );

  const handleToggleLike = useCallback(
    async (songId: string | number) => {
      await toggleLike(songId);
    },
    [toggleLike],
  );

  const renderSongRow = (song: Song, index: number) => {
    const isCurrent = currentSong?.id === song.id && isPlaying;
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
        className={cn(
          "group flex items-center gap-4 rounded-xl p-3 transition-all duration-200 border cursor-pointer",
          isCurrent
            ? "border-cyan-500/40 bg-gradient-to-r from-cyan-900/20 to-transparent shadow-[0_0_20px_rgba(6,182,212,0.1)]"
            : "border-cyan-500/10 hover:bg-cyan-950/30 hover:border-cyan-500/20",
        )}
        onClick={() => handlePlay(song)}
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
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            {isCurrent ? (
              <Pause className="size-3 text-cyan-300" />
            ) : (
              <Play className="size-3 text-cyan-300 fill-current" />
            )}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3
            className={cn(
              "text-sm font-semibold truncate",
              isCurrent ? "text-cyan-200" : "text-cyan-100 group-hover:text-cyan-200",
            )}
          >
            {song.title}
          </h3>
          <Link
            href={`/artists/${(song as { artists?: Array<{ slug: string }> }).artists?.[0]?.slug || song.artist_id || ""}`}
            onClick={(e) => e.stopPropagation()}
            className="truncate text-xs text-cyan-300/50 hover:text-cyan-300 transition-colors"
          >
            {artistName}
          </Link>
        </div>

        {song.album && (
          <span className="hidden md:block text-xs text-cyan-300/40 truncate max-w-[120px]">{song.album}</span>
        )}

        {song.duration && (
          <span className="text-xs text-cyan-300/40 font-mono shrink-0">
            {formatDuration(song.duration)}
          </span>
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            handleToggleLike(song.id);
          }}
          className={cn(
            "shrink-0 p-1.5 rounded-full transition-all",
            isLiked(song.id)
              ? "text-cyan-400 bg-cyan-500/15 hover:bg-cyan-500/25"
              : "text-cyan-300/40 hover:text-cyan-300/70 hover:bg-cyan-950/50",
          )}
          aria-label={isLiked(song.id) ? "Unlike" : "Like"}
        >
          <Heart
            className={`size-3.5 ${isLiked(song.id) ? "fill-current" : ""}`}
          />
        </button>
      </motion.div>
    );
  };

  if (loading && displayedSongs.length === 0) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="flex items-center gap-4 rounded-xl p-3 border border-cyan-500/10 bg-[#060a1a]/40 animate-pulse"
          >
            <div className="w-7 h-3 bg-cyan-500/10 rounded" />
            <div className="size-12 bg-cyan-500/10 rounded-lg shrink-0" />
            <div className="flex-1 space-y-1">
              <div className="h-3 bg-cyan-500/10 rounded w-3/4" />
              <div className="h-2 bg-cyan-500/10 rounded w-1/2" />
            </div>
          </motion.div>
        ))}
      </div>
    );
  }

  if (displayedSongs.length === 0) {
    return (
      <div className="mt-12">
        <EmptyState
          icon={Heart}
          title="No liked songs yet"
          description="Like songs while listening and they'll appear here."
          variant="fullscreen"
          action={
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 text-violet-950 font-semibold transition-all hover:from-cyan-400 hover:to-indigo-500"
            >
              Browse Music
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-cyan-100">Liked Songs</h2>
          <p className="text-sm text-cyan-300/50 mt-0.5">{filteredSongs.length} songs</p>
        </div>

        <button
          onClick={() => {
            const playerSongs = filteredSongs.map((song) =>
              mapDbSongToPlayer({
                ...song,
                lyrics_type: song.lyrics_type as "plain" | "lrc" | null | undefined,
              }),
            );
            requestPlaySong(playerSongs[0], { openFullScreen: false });
            usePlayerStore.getState().setSongs(playerSongs);
            toast.success(`Playing ${filteredSongs.length} liked songs`);
          }}
          disabled={filteredSongs.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-600/15 border border-cyan-400/30 text-cyan-100 font-medium transition-all hover:from-cyan-500/30 hover:to-indigo-600/25 hover:border-cyan-300 disabled:opacity-40"
        >
          <Play className="size-4 fill-current" />
          Play All
        </button>
      </div>

      <LibrarySearch
        songs={displayedSongs}
        onFilteredChange={handleFilteredChange}
        placeholder="Search liked songs..."
        genres={genres}
        artists={artists}
      />

      <div className="space-y-1">
        {filteredSongs.map((song, index) => renderSongRow(song, index))}
      </div>

      <div className="mt-8 border-t border-cyan-500/10 pt-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4">
          {displayedSongs.slice(0, 12).map((song, index) => (
            <SongCard
              key={song.id}
              song={song}
              index={index}
              onPlay={handlePlay}
              onToggleLike={handleToggleLike}
              isLiked={isLiked(song.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
