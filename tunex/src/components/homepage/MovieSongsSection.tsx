"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Film, Play, Music2, Calendar, ChevronRight } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import Link from "next/link";
import { usePlaybackAccess } from "@/lib/hooks/usePlaybackAccess";
import { getPublishedMoviesWithCounts } from "@/app/admin/actions/movies";
import type { Movie } from "@/app/admin/actions/movies";
import { getSongsByMovieId } from "@/app/admin/actions/movies";
import { mapDbSongToPlayer } from "@/lib/player/mapSongToPlayer";

interface MovieWithSongCount extends Movie {
  song_count: number;
}

export function MovieSongsSection() {
  const [movies, setMovies] = useState<MovieWithSongCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const { playCollection: requestPlayCollection } = usePlaybackAccess();

  const loadMovies = useCallback(async () => {
    try {
      const result = await getPublishedMoviesWithCounts(12);
      if (result.success) {
        setMovies(result.data || []);
      } else {
        setError(result.error || "Failed to load movies");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load movies");
      console.error("Failed to load movies:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadMovies();
  }, [loadMovies]);

  const handlePlayMovie = useCallback(
    async (movie: Movie, event: React.MouseEvent) => {
      event.stopPropagation();
      event.preventDefault();

      if (!requestPlayCollection) return;

      try {
        const songsResult = await getSongsByMovieId(movie.id);
        if (songsResult.success && songsResult.data && songsResult.data.length > 0) {
          const playerSongs = songsResult.data
            .filter((s) => s.published && !s.deleted_at)
            .map((s) => mapDbSongToPlayer(s));
          if (playerSongs.length > 0) {
            requestPlayCollection(playerSongs, 0);
          }
        }
      } catch (err) {
        console.error("Failed to play movie soundtrack:", err);
      }
    },
    [requestPlayCollection]
  );

  const getMovieArtwork = (movie: MovieWithSongCount): string | null => {
    return movie.poster_url || movie.backdrop_url || null;
  };

  if (loading) {
    return (
      <section className="mb-12 w-full">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Film className="size-5 text-cyan-400" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-200 bg-clip-text text-transparent">
              Movie Soundtracks
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[2/3] rounded-[22px] bg-white/[0.04] mb-3" />
              <div className="h-4 bg-white/[0.04] rounded w-3/4 mb-1.5" />
              <div className="h-3 bg-white/[0.04] rounded w-1/2" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error || movies.length === 0) {
    return null;
  }

  return (
    <section className="mb-12 w-full">
      {/* Header */}
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Film className="size-4 text-cyan-400" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-violet-200 via-cyan-200 to-indigo-200 bg-clip-text text-transparent">
              Cinematic Soundtracks
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-violet-300/60 font-normal">
            Iconic original scores and cinema soundtracks
          </p>
        </div>

        <Link
          href="/movies"
          className="text-xs font-semibold text-cyan-300/80 hover:text-cyan-200 transition-colors flex items-center gap-1 group"
        >
          <span>All Movies</span>
          <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* Movie Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4.5">
        {movies.map((movie, index) => {
          const artwork = getMovieArtwork(movie);
          const songCount = movie.song_count || 0;

          return (
            <Link
              key={movie.id}
              href={`/movie/${movie.slug || movie.id}`}
              className="group block relative"
            >
              <motion.div
                initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
                whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: index * 0.04 }}
                className="relative rounded-[22px] border border-violet-500/15 bg-white/[0.02] p-2 backdrop-blur-xl transition-all duration-300 hover:border-cyan-500/35 hover:bg-white/[0.05] hover:shadow-[0_12px_35px_rgba(6,182,212,0.18)]"
              >
                {/* Poster Artwork (2:3 aspect ratio) */}
                <div className="relative aspect-[2/3] rounded-[18px] overflow-hidden bg-[#17152e] mb-2.5 border border-violet-500/15">
                  {artwork ? (
                    <SafeImage
                      src={artwork}
                      alt={movie.name}
                      fill
                      className={`object-cover transition-transform duration-700 ${
                        shouldReduceMotion ? "" : "group-hover:scale-105"
                      }`}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 220px"
                    />
                  ) : (
                    <div className="size-full flex items-center justify-center bg-gradient-to-br from-violet-950/40 via-indigo-950/30 to-cyan-950/40">
                      <Film className="size-10 text-cyan-400/40" />
                    </div>
                  )}

                  {/* Gradient Shadow */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                  {/* Soundtrack Badge */}
                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide bg-[#111A32]/85 text-cyan-300 border border-cyan-500/25 backdrop-blur-md">
                      SOUNDTRACK
                    </span>
                  </div>

                  {/* Quick Play Soundtrack Button */}
                  <div className="absolute bottom-2 right-2">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={(e) => handlePlayMovie(movie, e)}
                      aria-label={`Play soundtrack for ${movie.name}`}
                      title="Play soundtrack"
                      className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 text-tx-metadata shadow-[0_0_18px_rgba(139,92,246,0.6)] backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    >
                      <Play className="size-4 fill-current ml-0.5" />
                    </motion.button>
                  </div>

                  {/* Bottom Meta Overlay */}
                  <div className="absolute bottom-2 left-2 pointer-events-none">
                    {songCount > 0 && (
                      <span className="text-[10px] font-semibold text-violet-200 flex items-center gap-1 drop-shadow-md">
                        <Music2 className="size-3 text-cyan-400" />
                        {songCount} {songCount === 1 ? "track" : "tracks"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Movie Title & Info */}
                <div className="px-1 pb-1">
                  <h3
                    title={movie.name}
                    className="truncate text-xs sm:text-sm font-semibold text-tx-heading group-hover:text-cyan-200 transition-colors"
                  >
                    {movie.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] text-violet-300/50">
                    {movie.release_year ? (
                      <span className="flex items-center gap-0.5">
                        <Calendar className="size-2.5" />
                        {movie.release_year}
                      </span>
                    ) : null}
                    {movie.language ? (
                      <span className="uppercase text-cyan-400/70 font-medium">
                        {movie.language}
                      </span>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
