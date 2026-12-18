"use client";

import { useState, useEffect, useCallback, use } from "react";
import { motion } from "framer-motion";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { usePlayerStore } from "@/lib/playerStore";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";
import { formatDuration } from "@/lib/utils";
import {
  Play,
  Pause,
  Heart,
  Shuffle,
  ListMusic,
  Music2,
  Disc3,
  ArrowLeft,
  Plus,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Album {
  id: string;
  name: string;
  artist_id?: string;
  artist_name: string;
  cover_url?: string;
  release_date?: string;
  description?: string;
  plays: number;
  created_at: string;
}

interface AlbumSong {
  id: string;
  album_id: string;
  song_id: string;
  track_number?: number;
  position?: number;
  songs: {
    id: string;
    title: string;
    artist: string;
    cover_url?: string;
    duration?: number;
    has_video?: boolean;
    has_lyrics?: boolean;
    is_verified?: boolean;
    video_url?: string;
    video_thumbnail?: string;
    lyrics?: string;
    lyrics_type?: string;
    album?: string;
    genre?: string;
    play_count?: number;
    plays?: number;
  } | null;
}

export default function AlbumDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [album, setAlbum] = useState<Album | null>(null);
  const [albumSongs, setAlbumSongs] = useState<AlbumSong[]>([]);
  const [relatedAlbums, setRelatedAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLiked, setIsLiked] = useState(false);
  const { slug } = use(params);

  const {
    playSong: requestPlaySong,
    playCollection: requestPlayCollection,
    addToQueueNext: requestAddToQueueNext,
  } = usePlaybackAccess();
  const currentSong = usePlayerStore((state) => state.currentSong);
  const isPlaying = usePlayerStore((state) => state.isPlaying);

  const loadAlbum = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let albumData: Album | null = null;

      const { data, error } = await supabase
        .from("albums")
        .select("*")
        .or(`id.eq.${slug},name.ilike.%${slug.replace(/-/g, " ")}%`)
        .eq("published", true)
        .eq("is_active", true)
        .is("deleted_at", null)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        console.error("Album query error:", error);
      }

      albumData = data as Album | null;

      if (!albumData) {
        setError("Album not found");
        setLoading(false);
        return;
      }

      setAlbum(albumData);

      const { data: songsData, error: songsError } = await supabase
        .from("album_songs")
        .select(`
          *,
          songs (*)
        `)
        .eq("album_id", albumData.id)
        .order("track_number", { ascending: true });

      if (songsError) {
        console.error("Album songs query error:", songsError);
      }

      setAlbumSongs((songsData as unknown as AlbumSong[]) || []);

      const { data: relatedData } = await supabase
        .from("albums")
        .select("*")
        .eq("artist_id", albumData.artist_id)
        .neq("id", albumData.id)
        .eq("published", true)
        .eq("is_active", true)
        .is("deleted_at", null)
        .limit(6);

      setRelatedAlbums((relatedData as Album[]) || []);
    } catch (err) {
      console.error("Failed to load album:", err);
      setError(err instanceof Error ? err.message : "Failed to load album");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAlbum();
  }, [loadAlbum]);

  const handlePlaySong = useCallback(
    (song: AlbumSong["songs"]) => {
      if (!song) return;
      const validSongs = albumSongs.filter((s) => s.songs);
      if (validSongs.length === 0) {
        const playerSong = mapDbSongToPlayer({
          ...song,
          lyrics_type: song.lyrics_type as "plain" | "lrc" | null | undefined,
        });
        requestPlaySong(playerSong, { openFullScreen: true });
        return;
      }
      const playerSongs = validSongs.map((s) =>
        mapDbSongToPlayer({
          ...s.songs!,
          lyrics_type: s.songs!.lyrics_type as "plain" | "lrc" | null | undefined,
        }),
      );
      const startIndex = playerSongs.findIndex((s) => String(s.id) === String(song.id));
      requestPlayCollection(playerSongs, startIndex >= 0 ? startIndex : 0);
    },
    [albumSongs, requestPlaySong, requestPlayCollection],
  );

  const handlePlayAll = useCallback(() => {
    const validSongs = albumSongs.filter((s) => s.songs);
    if (validSongs.length === 0) return;

    const playerSongs = validSongs
      .map((s) => {
        const song = s.songs!;
        return mapDbSongToPlayer({
          ...song,
          lyrics_type: song.lyrics_type as "plain" | "lrc" | null | undefined,
        });
      })
      .filter(Boolean);

    requestPlayCollection(playerSongs, 0);
  }, [albumSongs, requestPlayCollection]);

  const handleShuffle = useCallback(() => {
    const validSongs = albumSongs.filter((s) => s.songs);
    if (validSongs.length === 0) return;

    const playerSongs = validSongs
      .map((s) => {
        const song = s.songs!;
        return mapDbSongToPlayer({
          ...song,
          lyrics_type: song.lyrics_type as "plain" | "lrc" | null | undefined,
        });
      })
      .filter(Boolean)
      .sort(() => Math.random() - 0.5);

    requestPlayCollection(playerSongs, 0);
  }, [albumSongs, requestPlayCollection]);

  const handleAddToQueue = useCallback(
    (song: AlbumSong["songs"]) => {
      if (!song) return;
      const playerSong = mapDbSongToPlayer({
        ...song,
        lyrics_type: song.lyrics_type as "plain" | "lrc" | null | undefined,
      });
      if (requestAddToQueueNext(playerSong)) {
        toast.success(`Added "${song.title}" to queue`);
      }
    },
    [requestAddToQueueNext],
  );

  const handleToggleLike = useCallback(async () => {
    setIsLiked((prev) => !prev);
    toast.success(isLiked ? "Removed from liked albums" : "Added to liked albums");
  }, [isLiked]);

  const totalDuration = albumSongs
    .filter((s) => s.songs?.duration)
    .reduce((sum, s) => sum + (s.songs!.duration || 0), 0);

  const releaseYear = album?.release_date
    ? new Date(album.release_date).getFullYear()
    : null;

  if (loading) {
    return (
      <div className="relative min-h-screen bg-[#090b18] pt-24 px-4 md:px-8">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
        </div>

        <div className="relative max-w-7xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-10 h-10 rounded-full bg-cyan-500/10 animate-pulse" />
            <div className="h-8 w-48 bg-cyan-500/10 rounded animate-pulse" />
          </div>
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            <div className="w-48 h-48 md:w-56 md:h-56 rounded-xl bg-cyan-500/5 animate-pulse shrink-0" />
            <div className="flex-1 space-y-3">
              <div className="h-8 w-64 bg-cyan-500/5 rounded animate-pulse" />
              <div className="h-4 w-48 bg-cyan-500/5 rounded animate-pulse" />
              <div className="h-4 w-32 bg-cyan-500/5 rounded animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-16 bg-cyan-500/5 rounded-xl animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !album) {
    return (
      <div className="relative min-h-screen bg-[#090b18] flex items-center justify-center pt-24 px-4">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
        </div>

        <div className="relative z-10 text-center max-w-md">
          <Disc3 className="mx-auto mb-4 w-16 h-16 text-cyan-400/35" />
          <h1 className="text-2xl font-bold text-cyan-100 mb-2">
            {error === "Album not found" ? "Album not found" : "Something went wrong"}
          </h1>
          <p className="text-cyan-200/60 mb-6">
            {error === "Album not found"
              ? "The album you're looking for doesn't exist or has been removed."
              : error || "Failed to load album details."}
          </p>
          <Link
            href="/albums"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-600 text-violet-950 font-semibold transition-all hover:from-cyan-400 hover:to-indigo-500"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Albums
          </Link>
        </div>
      </div>
    );
  }

  const validSongs = albumSongs.filter((s) => s.songs);

  return (
    <div className="relative min-h-screen bg-[#090b18] text-cyan-50">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: "1s" }} />
      </div>

      {/* Album Header */}
      <div className="relative">
        <div className="absolute inset-0 h-64 md:h-80 overflow-hidden">
          {album.cover_url ? (
            <SafeImage
              src={album.cover_url}
              alt={album.name}
              fill
              className="object-cover opacity-25"
              priority
              unoptimized
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-600/20 to-indigo-800/20" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-[#090b18]/80 via-[#090b18]/80 to-[#090b18]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-24 pb-8">
          <Link
            href="/albums"
            className="inline-flex items-center gap-2 text-sm text-cyan-300/70 hover:text-cyan-200 transition-colors mb-6 group"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            Back to Albums
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col md:flex-row items-center md:items-end gap-6"
          >
            <div className="relative w-48 h-48 md:w-56 md:h-56 rounded-xl overflow-hidden border-4 border-cyan-500/15 shadow-2xl shrink-0">
              {album.cover_url ? (
                <SafeImage
                  src={album.cover_url}
                  alt={album.name}
                  fill
                  className="object-cover"
                  priority
                  unoptimized
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-cyan-600/30 via-indigo-600/20 to-violet-700/30 flex items-center justify-center">
                  <Disc3 className="w-16 h-16 text-cyan-400/60" strokeWidth={1} />
                </div>
              )}
            </div>

            <div className="text-center md:text-left flex-1 min-w-0">
              <p className="text-cyan-300/70 text-xs uppercase tracking-wider mb-2">
                Album
              </p>
              <h1 className="text-3xl md:text-5xl font-black text-cyan-50 mb-2 truncate">
                {album.name}
              </h1>
              <Link
                href={`/artists/${album.artist_id || ""}`}
                className="text-cyan-400 hover:text-cyan-300transition-colors text-lg"
              >
                {album.artist_name}
              </Link>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-3 text-sm text-cyan-300/60">
                {releaseYear && <span>{releaseYear}</span>}
                {releaseYear && <span>•</span>}
                <span>{validSongs.length} songs</span>
                {totalDuration > 0 && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDuration(totalDuration)}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 flex-wrap justify-center">
              <Button
                onClick={handlePlayAll}
                disabled={validSongs.length === 0}
                className="bg-gradient-to-r from-cyan-500 to-indigo-600 text-violet-950 hover:from-cyan-400 hover:to-indigo-500 rounded-full px-6 py-3 shadow-[0_0_25px_rgba(6,182,212,0.3)]"
              >
                <Play className="w-5 h-5 fill-current mr-2" />
                Play All
              </Button>
              <Button
                onClick={handleShuffle}
                disabled={validSongs.length === 0}
                variant="outline"
                className="border-cyan-500/20 bg-cyan-950/40 text-cyan-100 hover:bg-cyan-950/30 hover:border-cyan-400/40 rounded-full"
              >
                <Shuffle className="w-5 h-5 mr-2" />
                Shuffle
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleToggleLike}
                className={`rounded-full ${
                  isLiked ? "text-cyan-400" : "text-cyan-300/70"
                }`}
              >
                <Heart className={`w-5 h-5 ${isLiked ? "fill-current" : ""}`} />
              </Button>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Tracklist */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center gap-3 mb-6">
            <ListMusic className="w-6 h-6 text-cyan-400" />
            <h2 className="text-2xl md:text-3xl font-bold text-cyan-100">
              Tracklist
            </h2>
          </div>

          {validSongs.length === 0 ? (
            <div className="text-center py-16">
              <Music2 className="mx-auto mb-4 w-12 h-12 text-cyan-400/35" />
              <p className="text-cyan-200/60 text-lg">
                No songs available for this album yet.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {validSongs.map((item, index) => {
                const song = item.songs!;
                const isCurrentSong = currentSong?.id === song.id;
                const isCurrentPlaying = isCurrentSong && isPlaying;

                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    onClick={() => handlePlaySong(song)}
                    className={`group flex items-center gap-4 p-3 md:p-4 rounded-xl transition-all duration-200 cursor-pointer border ${
                      isCurrentSong
                        ? "border-cyan-400/30 bg-cyan-500/5 shadow-[0_0_20px_rgba(6,182,212,0.08)]"
                        : "border-cyan-500/10 bg-[#060a1a]/30 hover:bg-[#060a1a]/50 hover:border-cyan-500/20"
                    }`}
                  >
                    <div className="flex items-center justify-center w-8 text-cyan-300/50 text-sm font-medium">
                      {isCurrentPlaying ? (
                        <Pause className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <span className="group-hover:hidden">
                          {item.track_number || index + 1}
                        </span>
                      )}
                      {!isCurrentPlaying && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePlaySong(song);
                          }}
                          className="hidden group-hover:block text-cyan-200"
                        >
                          <Play className="w-4 h-4 fill-current" />
                        </button>
                      )}
                    </div>

                    <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-lg overflow-hidden bg-[#060a1a] shrink-0 border border-cyan-500/10">
                      {song.cover_url ? (
                        <SafeImage
                          src={song.cover_url}
                          alt={song.title}
                          fill
                          className="object-cover"
                          sizes="48px"
                          unoptimized
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-cyan-600/20 to-indigo-800/20 flex items-center justify-center">
                          <Music2 className="w-4 h-4 text-cyan-400/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        {isCurrentPlaying ? (
                          <Pause className="w-4 h-4 text-cyan-200" />
                        ) : (
                          <Play className="w-4 h-4 text-cyan-200 fill-current ml-0.5" />
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3
                        className={`truncate text-sm md:text-base font-medium ${
                          isCurrentSong ? "text-cyan-300" : "text-cyan-100"
                        }`}
                      >
                        {song.title}
                      </h3>
                      <p className="truncate text-xs md:text-sm text-cyan-300/60">
                        {song.artist}
                        {song.album && ` • ${song.album}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 md:gap-4 shrink-0">
                      {song.has_video && song.video_url && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const playerSong = mapDbSongToPlayer({
                              ...song,
                              lyrics_type: song.lyrics_type as "plain" | "lrc" | null | undefined,
                            });
                            requestPlaySong(playerSong, { openFullScreen: true, startInVideoMode: true });
                          }}
                          className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 text-[10px] font-bold transition"
                          title="Play in Video Mode"
                        >
                          VIDEO
                        </button>
                      )}
                      {(song.has_lyrics || Boolean(song.lyrics)) && (
                        <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/20 text-indigo-400 text-[10px] font-bold">
                          LYRICS
                        </span>
                      )}
                      <span className="text-xs text-cyan-300/40 font-mono w-10 text-right">
                        {formatDuration(song.duration)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToQueue(song);
                        }}
                        className="h-8 w-8 text-cyan-300/70 hover:text-cyan-100 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {/* Related Albums */}
      {relatedAlbums.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <Disc3 className="w-6 h-6 text-cyan-400" />
              <h2 className="text-2xl md:text-3xl font-bold text-cyan-100">
                More from {album.artist_name}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {relatedAlbums.map((relatedAlbum, index) => (
                <Link
                  key={relatedAlbum.id}
                  href={`/albums/${relatedAlbum.id}`}
                  className="group"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                    className="relative aspect-square rounded-xl overflow-hidden bg-[#060a1a]/30 mb-3 border border-transparent group-hover:border-cyan-500/20 transition-all duration-300"
                  >
                    {relatedAlbum.cover_url ? (
                      <SafeImage
                        src={relatedAlbum.cover_url}
                        alt={relatedAlbum.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-cyan-600/20 to-indigo-800/20 flex items-center justify-center">
                        <Disc3 className="w-8 h-8 text-cyan-400/40" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </motion.div>
                  <h3 className="truncate text-sm font-medium text-cyan-100 group-hover:text-cyan-200 transition-colors">
                    {relatedAlbum.name}
                  </h3>
                  <p className="truncate text-xs text-cyan-300/60">
                    {relatedAlbum.artist_name}
                  </p>
                </Link>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
