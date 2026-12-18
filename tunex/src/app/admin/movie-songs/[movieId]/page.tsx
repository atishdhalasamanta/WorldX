"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Music2,
  Plus,
  Loader2,
  Edit3,
  Trash2,
  Play,
  GripVertical,
  AlertCircle,
  RefreshCw,
  Clock,
  Zap,
  Disc,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import SafeImage from "@/components/ui/SafeImage";
import { useToast } from "@/components/ui/use-toast";

import {
  getMovieById,
  getSongsByMovieId,
  removeMovieSongRelationship,
  type Movie,
  type MovieSong,
} from "@/app/admin/actions/movies";
import { CUSTOM_THEME } from "@/app/admin/ui/theme";

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Resolves own song artwork: cover_url first, then thumbnail.
 * Movie poster is NOT used here — only as fallback in SongArtwork.
 */
function getOwnArtwork(song: MovieSong): string | null {
  return song.cover_url || song.thumbnail || null;
}

function SongArtwork({ song, movie }: { song: MovieSong; movie: Movie | null }) {
  const [imgError, setImgError] = useState(false);
  // Priority: own artwork -> movie poster (fallback only)
  const ownUrl = getOwnArtwork(song);
  const fallbackUrl = movie?.poster_url ?? null;
  const artworkUrl = imgError ? null : (ownUrl || fallbackUrl);

  if (!artworkUrl) {
    return (
      <div
        className="relative shrink-0 rounded-xl overflow-hidden border-2 flex items-center justify-center"
        style={{
          width: 56,
          height: 56,
          borderColor: CUSTOM_THEME.borderColor,
          background: `linear-gradient(135deg, ${CUSTOM_THEME.surfaceColor}, ${CUSTOM_THEME.cardBackground})`,
        }}
      >
        <Music2 className="w-6 h-6" style={{ color: CUSTOM_THEME.iconColor }} />
      </div>
    );
  }

  return (
    <div
      className="relative shrink-0 rounded-xl overflow-hidden border-2"
      style={{
        width: 56,
        height: 56,
        borderColor: CUSTOM_THEME.borderColor,
      }}
    >
      <SafeImage
        src={artworkUrl}
        alt={`${song.title} cover`}
        fill
        className="object-cover"
        sizes="56px"
        onError={() => setImgError(true)}
        unoptimized={false}
      />
    </div>
  );
}

export default function MovieSongsDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const movieId = params.movieId as string;

  const [movie, setMovie] = useState<Movie | null>(null);
  const [songs, setSongs] = useState<MovieSong[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [movieResult, songsResult] = await Promise.all([
        getMovieById(movieId),
        getSongsByMovieId(movieId),
      ]);

      if (movieResult.success && movieResult.data) {
        setMovie(movieResult.data);
      } else {
        const msg = movieResult.error || "Movie not found";
        setLoadError(msg);
        toast({ title: "Error", description: msg, variant: "destructive" });
        router.push("/admin/movie-songs");
        return;
      }

      if (songsResult.success) {
        setSongs(songsResult.data || []);
      } else {
        const msg = songsResult.error || "Failed to load songs";
        setLoadError(msg);
        toast({ title: "Error", description: msg, variant: "destructive" });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to load movie detail";
      setLoadError(msg);
      console.error("Failed to load movie detail:", error);
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [movieId, router, toast]);

  useEffect(() => {
    let cancelled = false;
    const doLoad = async () => {
      await loadData();
      if (!cancelled) void undefined;
    };
    queueMicrotask(() => void doLoad());
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const handleDeleteSong = async (songId: string, songTitle: string) => {
    const confirmed = confirm(
      `Remove "${songTitle}" from this movie?\n\nThe original song and its audio, cover and video stay in the TuneX library.`
    );
    if (!confirmed) return;

    setDeletingId(songId);
    try {
      const result = await removeMovieSongRelationship(movieId, songId);
      if (result.success) {
        setSongs((prev) => prev.filter((s) => s.id !== songId));
        toast({
          title: "Success",
          description: `"${songTitle}" removed from this movie. The original song is untouched.`,
        });
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to remove song from movie",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Failed to remove movie song relationship:", error);
      toast({
        title: "Error",
        description: "Failed to remove song from movie",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="relative">
          <div
            className="absolute inset-0 rounded-full blur-xl opacity-50 animate-pulse"
            style={{ background: `linear-gradient(135deg, ${CUSTOM_THEME.accentColor}, ${CUSTOM_THEME.secondaryAccent})` }}
          />
          <Loader2 className="w-8 h-8 animate-spin relative" style={{ color: CUSTOM_THEME.accentColor }} />
        </div>
      </div>
    );
  }

  if (loadError && !movie) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <AlertCircle className="w-12 h-12 mb-4" style={{ color: CUSTOM_THEME.accentColor }} />
        <h3 className="text-lg font-semibold mb-2" style={{ color: CUSTOM_THEME.primaryText }}>
          Failed to load movie
        </h3>
        <p className="text-sm mb-4 max-w-md" style={{ color: CUSTOM_THEME.mutedText }}>
          {loadError}
        </p>
        <Button
          onClick={() => window.location.reload()}
          className="gap-2"
          style={{
            background: `linear-gradient(135deg, ${CUSTOM_THEME.buttonBackground} 0%, ${CUSTOM_THEME.secondaryAccent} 100%)`,
            color: CUSTOM_THEME.buttonText,
          }}
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </Button>
      </div>
    );
  }

  if (!movie) return null;

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8 relative overflow-hidden">
      {/* Ambient Glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 size-[600px] rounded-full bg-violet-950/15 blur-[160px]" />
        <div className="absolute -right-40 top-20 size-[550px] rounded-full bg-purple-950/10 blur-[160px]" />
        <div className="absolute bottom-0 left-1/3 size-[600px] rounded-full bg-cyan-950/10 blur-[170px]" />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <Button
          variant="ghost"
          onClick={() => router.push("/admin/movie-songs")}
          className="gap-2 mb-4"
          style={{ color: CUSTOM_THEME.mutedText }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Movie Songs
        </Button>

        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
          {/* Movie poster */}
          <div
            className="relative size-24 md:size-32 rounded-xl overflow-hidden border-2 shrink-0 shadow-lg"
            style={{ borderColor: CUSTOM_THEME.borderColor }}
          >
            {(movie.poster_url || movie.backdrop_url) ? (
              <SafeImage
                src={movie.poster_url || movie.backdrop_url || ""}
                alt={movie.name}
                fill
                className="object-cover"
                sizes="(max-width: 128px) 100vw, 128px"
                onError={(e) => {
                  const img = e.target as HTMLImageElement;
                  img.style.display = "none";
                }}
              />
            ) : (
              <div
                className="flex h-full items-center justify-center"
                style={{ backgroundColor: CUSTOM_THEME.surfaceColor }}
              >
                <Music2 className="w-8 h-8" style={{ color: CUSTOM_THEME.iconColor }} />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold mb-1 bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              {movie.name}
            </h1>
            <p className="text-sm mb-2" style={{ color: CUSTOM_THEME.mutedText }}>
              {movie.release_year && <span>{movie.release_year}</span>}
              {movie.release_year && movie.language && <span> • </span>}
              {movie.language && <span>{movie.language}</span>}
              {!movie.release_year && !movie.language && <span>No details</span>}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge style={{ backgroundColor: `${CUSTOM_THEME.accentColor}22`, color: CUSTOM_THEME.buttonText }}>
                {songs.length} {songs.length === 1 ? "Song" : "Songs"}
              </Badge>
              {movie.published && (
                <Badge style={{ backgroundColor: `${CUSTOM_THEME.accentColor}33`, color: CUSTOM_THEME.buttonText }}>
                  Published
                </Badge>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => router.push(`/admin/movie-songs/${movie.id}/edit`)}
              variant="outline"
              className="gap-2 border-2"
              style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText }}
            >
              <Edit3 className="w-4 h-4" />
              Edit Movie
            </Button>
            <Button
              onClick={() => router.push(`/admin/movie-songs/${movie.id}/add`)}
              className="gap-2"
              style={{
                background: `linear-gradient(135deg, ${CUSTOM_THEME.buttonBackground} 0%, ${CUSTOM_THEME.secondaryAccent} 100%)`,
                color: CUSTOM_THEME.buttonText,
              }}
            >
              <Plus className="w-4 h-4" />
              Add Song
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Songs List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold" style={{ color: CUSTOM_THEME.primaryText }}>
            Songs
          </h2>
          {songs.length > 0 && (
            <span className="text-sm" style={{ color: CUSTOM_THEME.mutedText }}>
              {songs.length} track{songs.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {loadError && songs.length > 0 && (
          <div className="mb-4 p-3 rounded-xl border border-orange-500/30 bg-orange-500/5 text-sm" style={{ color: CUSTOM_THEME.mutedText }}>
            {"Warning: " + loadError + " — some data may be stale."}
          </div>
        )}

        {songs.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 rounded-2xl border-2"
            style={{
              borderColor: CUSTOM_THEME.borderColor,
              background: `linear-gradient(135deg, ${CUSTOM_THEME.cardBackground} 0%, ${CUSTOM_THEME.surfaceColor} 100%)`,
            }}
          >
            <div className="relative inline-flex mb-6">
              <div
                className="absolute inset-0 rounded-full blur-2xl opacity-30"
                style={{ background: `radial-gradient(circle, ${CUSTOM_THEME.accentColor}, transparent)` }}
              />
              <Music2 className="w-16 h-16 relative" style={{ color: CUSTOM_THEME.iconColor }} />
            </div>
            <h3 className="text-xl font-semibold mb-2" style={{ color: CUSTOM_THEME.primaryText }}>
              {loadError ? "Failed to load songs" : "No songs yet"}
            </h3>
            <p className="text-sm mb-6 max-w-xs mx-auto" style={{ color: CUSTOM_THEME.mutedText }}>
              {loadError ? loadError : "Add the first song to this movie."}
            </p>
            <div className="flex gap-2 justify-center">
              {loadError && (
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  className="gap-2"
                  style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.secondaryText }}
                >
                  <RefreshCw className="w-4 h-4" />
                  Retry
                </Button>
              )}
              {!loadError && (
                <Button
                  onClick={() => router.push(`/admin/movie-songs/${movie.id}/add`)}
                  className="gap-2"
                  style={{
                    background: `linear-gradient(135deg, ${CUSTOM_THEME.buttonBackground} 0%, ${CUSTOM_THEME.secondaryAccent} 100%)`,
                    color: CUSTOM_THEME.buttonText,
                  }}
                >
                  <Plus className="w-4 h-4" />
                  Add Song
                </Button>
              )}
            </div>
          </motion.div>
        ) : (
          <div
            className="rounded-2xl border-2 overflow-hidden"
            style={{ borderColor: CUSTOM_THEME.borderColor, backgroundColor: CUSTOM_THEME.cardBackground }}
          >
            <div className="divide-y" style={{ borderColor: CUSTOM_THEME.borderColor }}>
              <AnimatePresence>
                {songs.map((song, index) => (
                  <motion.div
                    key={song.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.03 }}
                    className="flex items-center gap-3 md:gap-4 p-3 md:p-4 hover:bg-white/5 transition-colors group"
                  >
                    {/* Track number */}
                    <div
                      className="hidden md:flex w-8 shrink-0 flex-col items-center justify-center gap-0.5"
                      style={{ color: CUSTOM_THEME.mutedText }}
                    >
                      <GripVertical className="w-3 h-3 opacity-40" />
                      <span className="text-xs font-mono">{String(index + 1).padStart(2, "0")}</span>
                    </div>

                    {/* Song artwork */}
                    <SongArtwork song={song} movie={movie} />

                    {/* Title & artist */}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate" style={{ color: CUSTOM_THEME.primaryText }}>
                        {song.title}
                      </p>
                      <p className="text-xs truncate mt-0.5" style={{ color: CUSTOM_THEME.mutedText }}>
                        {song.artist || "Unknown artist"}
                      </p>
                    </div>

                    {/* Duration */}
                    {song.duration ? (
                      <div className="hidden sm:flex items-center gap-1 text-xs shrink-0" style={{ color: CUSTOM_THEME.mutedText }}>
                        <Clock className="w-3 h-3" />
                        <span className="font-mono">{formatDuration(song.duration)}</span>
                      </div>
                    ) : null}

                    {/* Badges */}
                    <div className="hidden lg:flex items-center gap-1.5">
                      {song.featured && (
                        <Badge
                          variant="outline"
                          className="gap-1 text-xs"
                          style={{ borderColor: `${CUSTOM_THEME.accentColor}44`, color: CUSTOM_THEME.buttonText }}
                        >
                          <Zap className="w-3 h-3" />
                          Featured
                        </Badge>
                      )}
                      {song.audio_url && (
                        <Badge
                          variant="outline"
                          className="gap-1 text-xs"
                          style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.mutedText }}
                        >
                          <Play className="w-3 h-3" />
                          Audio
                        </Badge>
                      )}
                      {!song.audio_url && (
                        <Badge
                          variant="outline"
                          className="text-xs"
                          style={{ borderColor: `${CUSTOM_THEME.accentColor}44`, color: CUSTOM_THEME.mutedText }}
                        >
                          No Audio
                        </Badge>
                      )}
                      {song.has_video && (
                        <Badge
                          variant="outline"
                          className="text-xs"
                          style={{ borderColor: CUSTOM_THEME.borderColor, color: CUSTOM_THEME.mutedText }}
                        >
                          <Disc className="w-3 h-3 mr-1" />
                          Video
                        </Badge>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => router.push(`/admin/movie-songs/${movie.id}/${song.id}/edit`)}
                        className="gap-1 opacity-60 group-hover:opacity-100 transition-opacity"
                        style={{ color: CUSTOM_THEME.secondaryText }}
                      >
                        <Edit3 className="w-4 h-4" />
                        <span className="hidden md:inline">Edit</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteSong(song.id, song.title)}
                        disabled={deletingId === song.id}
                        className="gap-1 text-red-400 hover:text-red-300 opacity-60 group-hover:opacity-100 transition-opacity"
                      >
                        {deletingId === song.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                        <span className="hidden md:inline">Remove</span>
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
